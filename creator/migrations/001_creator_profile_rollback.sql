-- Rollback for creator/migrations/001_creator_profile.sql
-- Removes only Creator Profile objects. Does not touch public.profiles,
-- public.subscriptions, auth.users, handle_new_user, or the avatars bucket.
--
-- DO NOT run this on the live project unless Mitul asks to undo the migration.
-- Storage objects inside the cp- buckets are deleted with the buckets.

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    drop policy if exists cp_storage_public_read on storage.objects;
    drop policy if exists cp_storage_owner_read_private on storage.objects;
    drop policy if exists cp_storage_owner_insert on storage.objects;
    drop policy if exists cp_storage_owner_update on storage.objects;
    drop policy if exists cp_storage_owner_delete on storage.objects;
    delete from storage.objects where bucket_id in ('cp-avatars', 'cp-portfolio', 'cp-analytics-screenshots');
    delete from storage.buckets where id in ('cp-avatars', 'cp-portfolio', 'cp-analytics-screenshots');
  end if;
end $$;

drop schema if exists creator_profile cascade;
