-- Record every reserved video server-side so refunds can be tied to a failed
-- reservation. consume_video() still uses auth.uid(); refunds move to a
-- service-role-only function. refund_video stays executable by authenticated
-- until 20270102071300, so the current app keeps working until that revoke.

create table if not exists public.video_reservations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  source       text not null check (source in ('subscription', 'topup', 'trial')),
  status       text not null default 'reserved'
                 check (status in ('reserved', 'failed', 'consumed', 'refunded')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  consumed_at  timestamptz,
  refunded_at  timestamptz
);

create index if not exists video_reservations_user_idx
  on public.video_reservations (user_id, created_at desc);
create index if not exists video_reservations_status_idx
  on public.video_reservations (status, created_at desc);

alter table public.video_reservations enable row level security;
-- No policies: anon/authenticated cannot read or write. Service role bypasses RLS.

revoke all on table public.video_reservations from public, anon, authenticated;
grant all on table public.video_reservations to service_role;

-- Same quota logic as the live consume_video(), plus a reservation row.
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
  src text;
  rem int;
  rid uuid;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;

  -- 1) Active subscription: monthly allowance, then roll-over top-ups.
  select * into s from subscriptions where user_id = uid for update;
  if found and s.status = 'active' then
    if s.current_period_end is not null and now() >= s.current_period_end then
      if s.cancel_at_period_end then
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
    if s.status = 'active' then
      lim := plan_video_limit(s.plan);
      if s.videos_used < lim then
        update subscriptions set videos_used = videos_used + 1, updated_at = now()
         where user_id = uid;
        src := 'subscription';
        rem := lim - s.videos_used - 1;
      elsif s.topup_balance > 0 then
        update subscriptions set topup_balance = topup_balance - 1, updated_at = now()
         where user_id = uid;
        src := 'topup';
        rem := s.topup_balance - 1;
      else
        return jsonb_build_object('ok', false, 'reason', 'limit_reached', 'source', 'subscription');
      end if;
    end if;
  end if;

  -- 2) Free trial (one-time; count from billing_plans 'free').
  if src is null then
    select free_trial_used into tr from profiles where user_id = uid for update;
    if tr is null then tr := 0; end if;
    if tr < free_lim then
      update profiles set free_trial_used = tr + 1, updated_at = now() where user_id = uid;
      src := 'trial';
      rem := free_lim - tr - 1;
    else
      return jsonb_build_object('ok', false, 'reason', 'limit_reached', 'source', 'trial');
    end if;
  end if;

  insert into video_reservations (user_id, source, status)
    values (uid, src, 'reserved')
    returning id into rid;

  return jsonb_build_object(
    'ok', true,
    'source', src,
    'remaining', rem,
    'reservation_id', rid
  );
end;
$$;

-- Mark a successful generation so the reservation can no longer be refunded.
create or replace function public.complete_video_reservation(p_reservation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated int;
begin
  if p_reservation_id is null then
    return false;
  end if;

  update video_reservations
     set status = 'consumed',
         consumed_at = coalesce(consumed_at, now()),
         updated_at = now()
   where id = p_reservation_id
     and status = 'reserved';

  get diagnostics updated = row_count;
  if updated > 0 then
    return true;
  end if;

  -- Idempotent: already consumed is success.
  return exists (
    select 1 from video_reservations
     where id = p_reservation_id and status = 'consumed'
  );
end;
$$;

-- Refund one recorded reservation. Idempotent. Never refunds a consumed unit.
create or replace function public.refund_video_reservation(p_reservation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  r video_reservations%rowtype;
begin
  if p_reservation_id is null then
    return false;
  end if;

  select * into r
    from video_reservations
   where id = p_reservation_id
   for update;

  if not found then
    return false;
  end if;

  if r.status = 'refunded' then
    return true; -- idempotent
  end if;

  if r.status = 'consumed' then
    return false; -- successful generation; do not restore quota
  end if;

  -- reserved or failed → restore the matching quota bucket once.
  if r.source = 'subscription' then
    update subscriptions
       set videos_used = greatest(videos_used - 1, 0), updated_at = now()
     where user_id = r.user_id;
  elsif r.source = 'topup' then
    update subscriptions
       set topup_balance = topup_balance + 1, updated_at = now()
     where user_id = r.user_id;
  else
    update profiles
       set free_trial_used = greatest(free_trial_used - 1, 0), updated_at = now()
     where user_id = r.user_id;
  end if;

  update video_reservations
     set status = 'refunded',
         refunded_at = now(),
         updated_at = now()
   where id = r.id;

  return true;
end;
$$;

revoke all on function public.complete_video_reservation(uuid) from public, anon, authenticated;
revoke all on function public.refund_video_reservation(uuid) from public, anon, authenticated;
grant execute on function public.complete_video_reservation(uuid) to service_role;
grant execute on function public.refund_video_reservation(uuid) to service_role;

-- consume_video stays callable by the signed-in user (generation routes use the
-- user session). Keep existing grants.
grant execute on function public.consume_video() to authenticated, service_role;
