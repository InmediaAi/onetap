-- Rollback for 20270102071000_video_reservations.sql
-- Restores the live consume_video() body and drops reservation objects.
-- Does not re-grant refund_video; that is handled by the later revoke rollback.

drop function if exists public.refund_video_reservation(uuid);
drop function if exists public.complete_video_reservation(uuid);

create or replace function public.consume_video()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s   subscriptions%rowtype;
  lim int;
  tr  int;
  free_lim int := coalesce((select video_limit from billing_plans where id = 'free'), 0);
  uid uuid := auth.uid();
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;

  -- 1) Active subscription: monthly allowance, then roll-over top-ups.
  select * into s from subscriptions where user_id = uid for update;
  if found and s.status = 'active' then
    if s.current_period_end is not null and now() >= s.current_period_end then
      if s.cancel_at_period_end then
        -- Scheduled cancellation reached its cycle end → lapse, do NOT renew.
        update subscriptions set status = 'cancelled', updated_at = now()
         where user_id = uid
        returning * into s;
      else
        update subscriptions
           set videos_used = 0,
               current_period_start = s.current_period_end,
               current_period_end   = s.current_period_end + interval '1 month',
               updated_at = now()
         where user_id = uid
        returning * into s;
      end if;
    end if;
    -- Skip the subscription grant if it just lapsed above (falls to free trial).
    if s.status = 'active' then
      lim := plan_video_limit(s.plan);
      if s.videos_used < lim then
        update subscriptions set videos_used = videos_used + 1, updated_at = now()
         where user_id = uid;
        return jsonb_build_object('ok', true, 'source', 'subscription',
                                  'remaining', lim - s.videos_used - 1);
      elsif s.topup_balance > 0 then
        update subscriptions set topup_balance = topup_balance - 1, updated_at = now()
         where user_id = uid;
        return jsonb_build_object('ok', true, 'source', 'topup',
                                  'remaining', s.topup_balance - 1);
      end if;
      return jsonb_build_object('ok', false, 'reason', 'limit_reached', 'source', 'subscription');
    end if;
  end if;

  -- 2) Free trial (one-time; count from billing_plans 'free').
  select free_trial_used into tr from profiles where user_id = uid for update;
  if tr is null then tr := 0; end if;
  if tr < free_lim then
    update profiles set free_trial_used = tr + 1, updated_at = now() where user_id = uid;
    return jsonb_build_object('ok', true, 'source', 'trial', 'remaining', free_lim - tr - 1);
  end if;

  return jsonb_build_object('ok', false, 'reason', 'limit_reached', 'source', 'trial');
end;
$$;

drop table if exists public.video_reservations;
