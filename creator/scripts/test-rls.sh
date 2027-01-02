#!/usr/bin/env bash
# Local RLS test for the Creator Profile schema. Does not touch the live Supabase project.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="${CREATOR_PROFILE_TEST_DB:-creator_profile_app_test}"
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

sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/migrations/001_creator_profile.sql"
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/migrations/002_creator_profile_v2.sql"

sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'other@example.com');

insert into creator_profile.profiles (user_id, slug, status, display_name, contact_email, show_contact_email, bio, section_visibility)
values
  ('11111111-1111-1111-1111-111111111111', 'owner-one', 'published', 'Owner One', 'secret@example.com', false, 'Hidden bio', '{"about": false}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'draft-two', 'draft', 'Draft Two', 'hidden@example.com', false, 'Draft bio', '{}'::jsonb);

insert into creator_profile.social_metrics (profile_id, metric_key, metric_label, value_text, source, as_of_date)
select id, 'followers', 'Followers', '10', 'self_reported', current_date
from creator_profile.profiles where slug = 'owner-one';
SQL

fail() { echo "FAIL: $1"; exit 1; }

# anon cannot read base tables
if sudo -u postgres psql -d "$DB" -c "set role anon; select count(*) from creator_profile.profiles;" >/tmp/cp-anon-base.txt 2>&1; then
  fail "anon could read creator_profile.profiles"
fi

# anon can read published public view, not draft, and hidden about is omitted
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
set role anon;
do $$
declare
  published int;
  drafts int;
  bio text;
  email text;
begin
  select count(*) into published from creator_profile.public_pages where slug = 'owner-one';
  select count(*) into drafts from creator_profile.public_pages where slug = 'draft-two';
  select public_pages.bio, public_pages.contact_email into bio, email from creator_profile.public_pages where slug = 'owner-one';
  if published <> 1 then raise exception 'published profile missing from public view'; end if;
  if drafts <> 0 then raise exception 'draft leaked into public view'; end if;
  if bio is not null then raise exception 'hidden about section leaked bio'; end if;
  if email is not null then raise exception 'contact email leaked while hidden'; end if;
end $$;
SQL

# authenticated owner can read own row, not the other user's
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$
declare mine int; theirs int;
begin
  select count(*) into mine from creator_profile.profiles where slug = 'owner-one';
  select count(*) into theirs from creator_profile.profiles where slug = 'draft-two';
  if mine <> 1 then raise exception 'owner could not read own profile'; end if;
  if theirs <> 0 then raise exception 'owner could read another profile'; end if;
end $$;
SQL

# reserved slug rejected
if sudo -u postgres psql -d "$DB" -c "update creator_profile.profiles set slug = 'editor' where slug = 'owner-one';" >/tmp/cp-reserved.txt 2>&1; then
  fail "reserved slug was accepted"
fi

# authenticated user cannot write verified source
if sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" <<'SQL' >/tmp/cp-verified.txt 2>&1
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into creator_profile.social_metrics (profile_id, metric_key, value_text, source, as_of_date)
select id, 'followers', '99', 'verified_connected_account', current_date
from creator_profile.profiles where user_id = '11111111-1111-1111-1111-111111111111';
SQL
then
  fail "authenticated user wrote verified_connected_account"
fi

# rollback removes the schema
sudo -u postgres psql -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/migrations/001_creator_profile_rollback.sql"
gone="$(sudo -u postgres psql -d "$DB" -tAc "select count(*) from information_schema.schemata where schema_name = 'creator_profile'")"
if [ "$gone" != "0" ]; then
  fail "rollback left creator_profile schema"
fi

echo "RLS checks passed"
