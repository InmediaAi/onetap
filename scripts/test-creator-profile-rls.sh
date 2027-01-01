#!/usr/bin/env bash
# Local RLS test for creator_profile. Does NOT touch the live Supabase project.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="${CREATOR_PROFILE_TEST_DB:-creator_profile_test}"
PSQL=(sudo -u postgres psql -v ON_ERROR_STOP=1)

"${PSQL[@]}" -c "DROP DATABASE IF EXISTS ${DB};"
"${PSQL[@]}" -c "CREATE DATABASE ${DB};"

sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
create extension if not exists pgcrypto;
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text
);
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;
grant usage on schema auth to anon, authenticated, service_role;
SQL

sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/supabase/migrations/20270101000000_creator_profile.sql"

sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com');

insert into creator_profile.profiles (user_id, slug, status, display_name, contact_email, show_contact_email)
values
  ('11111111-1111-1111-1111-111111111111', 'owner-one', 'published', 'Owner One', 'secret@example.com', false),
  ('22222222-2222-2222-2222-222222222222', 'draft-two', 'draft', 'Draft Two', 'hidden@example.com', false);

insert into creator_profile.services (profile_id, name, starting_price, rate_visibility)
select id, 'UGC video', 150, 'show_price' from creator_profile.profiles where slug = 'owner-one';
insert into creator_profile.services (profile_id, name, starting_price, rate_visibility)
select id, 'Private package', 900, 'hidden' from creator_profile.profiles where slug = 'owner-one';

-- anon can read the public view for published profiles only
set role anon;
do $$
declare n int; email text; price numeric;
begin
  select count(*) into n from creator_profile.public_pages;
  if n <> 1 then raise exception 'anon should see 1 published page, saw %', n; end if;
  select contact_email into email from creator_profile.public_pages where slug = 'owner-one';
  if email is not null then raise exception 'private email leaked to anon'; end if;
  select (services->0->>'starting_price')::numeric into price from creator_profile.public_pages where slug = 'owner-one';
  if price is distinct from 150 then raise exception 'public price missing'; end if;
  if exists (
    select 1 from creator_profile.public_pages,
    jsonb_array_elements(services) s
    where s->>'name' = 'Private package'
  ) then raise exception 'hidden service leaked'; end if;
end $$;

-- anon cannot read base tables
do $$
begin
  begin
    perform 1 from creator_profile.profiles;
    raise exception 'anon should not read base profiles';
  exception when insufficient_privilege then
    null;
  end;
end $$;
reset role;

-- owner can read own row; other user cannot
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$
declare n int;
begin
  select count(*) into n from creator_profile.profiles;
  if n <> 1 then raise exception 'owner should see only own profile, saw %', n; end if;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$
declare n int;
begin
  select count(*) into n from creator_profile.profiles where slug = 'owner-one';
  if n <> 0 then raise exception 'other user saw owner profile'; end if;
end $$;
reset role;

select 'creator_profile RLS checks passed' as result;
SQL
