-- Users may UPDATE only the profile columns the app writes from the signed-in
-- session. Sensitive columns (free_trial_used, email, username, model_url,
-- attribution, mailchimp_registered, identity keys) stay server/RPC-only.
-- A trigger is defense in depth if table-level UPDATE is re-granted later.

revoke update on table public.profiles from anon, authenticated;

grant update (
  favorite_brands,
  selfie_url,
  body_url,
  left_url,
  right_url,
  back_url,
  height_inches,
  style,
  categories,
  goals,
  scene_mood,
  scene_setting,
  onboarded,
  display_name,
  updated_at
) on table public.profiles to authenticated;

create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- SECURITY DEFINER quota/username RPCs run as the function owner.
  -- PostgREST service-role writes use role service_role.
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  if new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at
     or new.username is distinct from old.username
     or new.email is distinct from old.email
     or new.free_trial_used is distinct from old.free_trial_used
     or new.side_url is distinct from old.side_url
     or new.model_url is distinct from old.model_url
     or new.utm_campaign is distinct from old.utm_campaign
     or new.utm_source is distinct from old.utm_source
     or new.utm_medium is distinct from old.utm_medium
     or new.campaign_product is distinct from old.campaign_product
     or new.attributed_at is distinct from old.attributed_at
     or new.mailchimp_registered is distinct from old.mailchimp_registered
  then
    raise exception 'protected profile columns cannot be updated by this role';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_sensitive_columns on public.profiles;
create trigger protect_profile_sensitive_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_sensitive_columns();

revoke all on function public.protect_profile_sensitive_columns() from public, anon, authenticated;
