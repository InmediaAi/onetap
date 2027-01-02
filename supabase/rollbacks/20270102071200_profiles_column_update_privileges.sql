-- Rollback for 20270102071200_profiles_column_update_privileges.sql

drop trigger if exists protect_profile_sensitive_columns on public.profiles;
drop function if exists public.protect_profile_sensitive_columns();

revoke update (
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
) on table public.profiles from authenticated;

grant update on table public.profiles to anon, authenticated;
