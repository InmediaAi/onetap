-- OneTap Creator Profile — final additive migration
-- Isolated schema so nothing clashes with public.subscriptions, handle_new_user,
-- the avatars bucket, or other onetapatelier.com objects.
--
-- DO NOT apply this file from the agent. Mitul applies it after review.
-- How to apply:
--   1. Local check: creator/scripts/test-rls.sh
--   2. Supabase SQL editor: paste this file and run once.
--   3. Project Settings → API → Exposed schemas: add `creator_profile`.
--      The custom schema is preferred over cp_ tables in public, because it
--      keeps creator data out of the existing public API. Exposing it is one
--      dashboard click; the migration itself does not change API settings.
--
-- Additive only. Existing auth.users, public.profiles, public.subscriptions,
-- public.handle_new_user and the private `avatars` bucket are left unchanged.
-- Creator Profile rows are created when a signed-in user claims a draft.
-- Rollback: creator/migrations/001_creator_profile_rollback.sql

create extension if not exists "pgcrypto";

create schema if not exists creator_profile;

revoke all on schema creator_profile from public;
grant usage on schema creator_profile to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type creator_profile.platform_type as enum
    ('instagram', 'tiktok', 'youtube', 'x', 'threads', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.metric_source as enum
    ('verified_connected_account', 'self_reported', 'public_info');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.profile_status as enum
    ('draft', 'published', 'unpublished');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.rate_visibility as enum
    ('show_price', 'on_request', 'hidden');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.availability_status as enum
    ('available', 'limited', 'unavailable');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.layout_preset as enum
    ('portfolio_first', 'sponsored_posts');
exception when duplicate_object then null; end $$;

do $$ begin
  create type creator_profile.enquiry_status as enum
    ('new', 'read', 'replied', 'archived', 'spam');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function creator_profile.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- profiles: one row per auth user
-- ---------------------------------------------------------------------
create table if not exists creator_profile.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  status creator_profile.profile_status not null default 'draft',
  display_name text not null default '',
  handle text,
  headline text,
  photo_path text,
  photo_url text,
  location text,
  niches text[] not null default '{}',
  bio text,
  intro text,
  availability creator_profile.availability_status,
  turnaround text,
  usage_rights text,
  contact_email text,
  show_contact_email boolean not null default false,
  about text,
  ugc_capabilities text[] not null default '{}',
  layout_preset creator_profile.layout_preset not null default 'portfolio_first',
  section_visibility jsonb not null default '{
    "brands": true, "photos": true, "videos": true, "capabilities": true,
    "audience": true, "testimonials": true, "services": true, "about": true, "enquire": true
  }'::jsonb,
  section_order text[] not null default array[
    'brands','photos','videos','capabilities','audience','testimonials','services','about','enquire'
  ],
  is_demo boolean not null default false,
  draft_suggestions jsonb not null default '[]'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.reserved_slugs (
  slug text primary key
);

insert into creator_profile.reserved_slugs (slug) values
  ('admin'), ('api'), ('dashboard'), ('edit'), ('editor'), ('login'), ('signup'),
  ('onboarding'), ('preview'), ('onetap'), ('atelier'), ('support'), ('help'),
  ('about'), ('pricing'), ('new'), ('me'), ('profile'), ('auth'), ('create'),
  ('media-kit'), ('fonts'), ('demo'), ('favicon'), ('robots'), ('sitemap')
on conflict do nothing;

create table if not exists creator_profile.slug_history (
  old_slug text primary key,
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  changed_at timestamptz not null default now()
);

-- Runs as definer so the reserved-slug and slug-history checks still work
-- when the calling role cannot read those tables.
create or replace function creator_profile.check_reserved_slug()
returns trigger
language plpgsql
security definer
set search_path = creator_profile, pg_temp
as $$
begin
  if exists (select 1 from creator_profile.reserved_slugs r where r.slug = new.slug) then
    raise exception 'Slug % is reserved', new.slug;
  end if;
  if exists (
    select 1 from creator_profile.slug_history h
    where h.old_slug = new.slug and h.profile_id <> new.id
  ) then
    raise exception 'Slug % is reserved by a previous link', new.slug;
  end if;
  return new;
end $$;

revoke all on function creator_profile.check_reserved_slug() from public, anon, authenticated;

drop trigger if exists profiles_reserved_slug on creator_profile.profiles;
create trigger profiles_reserved_slug
  before insert or update of slug on creator_profile.profiles
  for each row execute function creator_profile.check_reserved_slug();

create or replace function creator_profile.record_slug_change()
returns trigger language plpgsql security definer
set search_path = creator_profile, pg_temp as $$
begin
  if new.slug <> old.slug then
    delete from creator_profile.slug_history
      where old_slug = new.slug and profile_id = new.id;
    insert into creator_profile.slug_history (old_slug, profile_id)
      values (old.slug, new.id)
      on conflict (old_slug) do update
        set profile_id = excluded.profile_id, changed_at = now();
  end if;
  return new;
end $$;

drop trigger if exists profiles_slug_history on creator_profile.profiles;
create trigger profiles_slug_history
  after update of slug on creator_profile.profiles
  for each row execute function creator_profile.record_slug_change();

revoke all on function creator_profile.record_slug_change() from public, anon, authenticated;

-- Clients may not label their own stats as verified. Only the service role may.
create or replace function creator_profile.guard_verified_source()
returns trigger
language plpgsql
set search_path = creator_profile, pg_temp
as $$
begin
  if new.source = 'verified_connected_account'
     and current_user is distinct from 'service_role'
     and current_user is distinct from 'postgres'
     and current_user is distinct from 'supabase_admin' then
    raise exception 'verified_connected_account can only be set by the server';
  end if;
  return new;
end $$;

revoke all on function creator_profile.guard_verified_source() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Child tables
-- ---------------------------------------------------------------------
create table if not exists creator_profile.social_accounts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  platform creator_profile.platform_type not null,
  profile_url text not null,
  handle text,
  show_on_profile boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, platform)
);

create table if not exists creator_profile.social_metrics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  platform creator_profile.platform_type,
  metric_key text not null,
  metric_label text,
  value_text text,
  value_numeric numeric,
  source creator_profile.metric_source not null default 'self_reported',
  source_note text,
  as_of_date date not null,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (value_numeric is not null or (value_text is not null and value_text <> ''))
);

create table if not exists creator_profile.audience_insights (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references creator_profile.profiles (id) on delete cascade,
  top_countries jsonb,
  age_groups jsonb,
  gender_split jsonb,
  source creator_profile.metric_source not null default 'self_reported',
  as_of_date date,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text,
  media_url text not null,
  poster_path text,
  poster_url text,
  title text,
  caption text,
  category text,
  tags text[] not null default '{}',
  brand_name text,
  work_kind text check (work_kind is null or work_kind in ('paid', 'gifted', 'sample')),
  duration_seconds integer,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  name text not null,
  description text,
  deliverables text,
  starting_price numeric(12,2) check (starting_price is null or starting_price >= 0),
  currency char(3) not null default 'USD',
  rate_visibility creator_profile.rate_visibility not null default 'on_request',
  turnaround text,
  usage_rights text,
  is_featured boolean not null default false,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists services_one_featured_idx
  on creator_profile.services (profile_id) where is_featured;

create table if not exists creator_profile.past_brands (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  brand_name text not null,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.testimonials (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  quote text not null check (char_length(quote) between 1 and 600),
  author_name text,
  author_role text,
  brand_name text,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.enquiries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  brand_name text not null check (char_length(brand_name) between 1 and 120),
  contact_name text,
  work_email text not null,
  campaign_type text,
  budget_range text,
  message text not null check (char_length(message) between 1 and 4000),
  source text,
  status creator_profile.enquiry_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists creator_profile.page_views (
  id bigint generated always as identity primary key,
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  source text,
  occurred_at timestamptz not null default now()
);

create table if not exists creator_profile.ai_generations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  feature text not null,
  provider text,
  model text,
  status text not null default 'succeeded',
  created_at timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','social_accounts','social_metrics','audience_insights',
    'portfolio_items','services','past_brands','testimonials','enquiries'
  ]
  loop
    execute format(
      'drop trigger if exists %I_updated_at on creator_profile.%I', t, t
    );
    execute format(
      'create trigger %I_updated_at before update on creator_profile.%I
       for each row execute function creator_profile.set_updated_at()', t, t
    );
  end loop;
end $$;

alter table creator_profile.profiles
  add column if not exists draft_suggestions jsonb not null default '[]'::jsonb;
alter table creator_profile.social_metrics
  add column if not exists source_note text;

create index if not exists profiles_status_idx on creator_profile.profiles (status);
create index if not exists social_accounts_profile_idx on creator_profile.social_accounts (profile_id, sort_order);
create index if not exists social_metrics_profile_idx on creator_profile.social_metrics (profile_id, is_visible, sort_order);
create index if not exists portfolio_items_profile_idx on creator_profile.portfolio_items (profile_id, is_visible, sort_order);
create index if not exists services_profile_idx on creator_profile.services (profile_id, is_visible, sort_order);
create index if not exists past_brands_profile_idx on creator_profile.past_brands (profile_id, sort_order);
create index if not exists testimonials_profile_idx on creator_profile.testimonials (profile_id, sort_order);
create index if not exists enquiries_profile_idx on creator_profile.enquiries (profile_id, created_at desc);
create index if not exists page_views_profile_idx on creator_profile.page_views (profile_id, occurred_at desc);

-- ---------------------------------------------------------------------
-- Ownership helper
-- ---------------------------------------------------------------------
create or replace function creator_profile.owns_profile(p_profile_id uuid)
returns boolean language sql stable security definer
set search_path = creator_profile, pg_temp as $$
  select exists (
    select 1 from creator_profile.profiles p
    where p.id = p_profile_id and p.user_id = auth.uid()
  );
$$;

revoke all on function creator_profile.owns_profile(uuid) from public, anon;
grant execute on function creator_profile.owns_profile(uuid) to authenticated, service_role;

create or replace function creator_profile.section_shown(p_visibility jsonb, p_key text)
returns boolean
language sql
immutable
set search_path = creator_profile, pg_temp
as $$
  select coalesce((p_visibility ->> p_key)::boolean, true);
$$;

revoke all on function creator_profile.section_shown(jsonb, text) from public;
grant execute on function creator_profile.section_shown(jsonb, text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table creator_profile.profiles enable row level security;
alter table creator_profile.reserved_slugs enable row level security;
alter table creator_profile.slug_history enable row level security;
alter table creator_profile.social_accounts enable row level security;
alter table creator_profile.social_metrics enable row level security;
alter table creator_profile.audience_insights enable row level security;
alter table creator_profile.portfolio_items enable row level security;
alter table creator_profile.services enable row level security;
alter table creator_profile.past_brands enable row level security;
alter table creator_profile.testimonials enable row level security;
alter table creator_profile.enquiries enable row level security;
alter table creator_profile.page_views enable row level security;
alter table creator_profile.ai_generations enable row level security;

drop policy if exists profiles_owner_select on creator_profile.profiles;
create policy profiles_owner_select on creator_profile.profiles
  for select to authenticated using (user_id = auth.uid());
drop policy if exists profiles_owner_insert on creator_profile.profiles;
create policy profiles_owner_insert on creator_profile.profiles
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists profiles_owner_update on creator_profile.profiles;
create policy profiles_owner_update on creator_profile.profiles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists profiles_owner_delete on creator_profile.profiles;
create policy profiles_owner_delete on creator_profile.profiles
  for delete to authenticated using (user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array[
    'social_accounts','social_metrics','audience_insights','portfolio_items',
    'services','past_brands','testimonials'
  ]
  loop
    execute format('drop policy if exists %I_owner_all on creator_profile.%I', t, t);
    if t in ('social_metrics', 'audience_insights') then
      execute format(
        'create policy %I_owner_all on creator_profile.%I for all to authenticated
         using (creator_profile.owns_profile(profile_id))
         with check (
           creator_profile.owns_profile(profile_id)
           and source is distinct from ''verified_connected_account''
         )', t, t
      );
    else
      execute format(
        'create policy %I_owner_all on creator_profile.%I for all to authenticated
         using (creator_profile.owns_profile(profile_id))
         with check (creator_profile.owns_profile(profile_id))', t, t
      );
    end if;
  end loop;
end $$;

drop policy if exists enquiries_owner_select on creator_profile.enquiries;
create policy enquiries_owner_select on creator_profile.enquiries
  for select to authenticated using (creator_profile.owns_profile(profile_id));
drop policy if exists enquiries_owner_update on creator_profile.enquiries;
create policy enquiries_owner_update on creator_profile.enquiries
  for update to authenticated
  using (creator_profile.owns_profile(profile_id))
  with check (creator_profile.owns_profile(profile_id));

drop policy if exists page_views_owner_select on creator_profile.page_views;
create policy page_views_owner_select on creator_profile.page_views
  for select to authenticated using (creator_profile.owns_profile(profile_id));

drop policy if exists ai_owner_select on creator_profile.ai_generations;
create policy ai_owner_select on creator_profile.ai_generations
  for select to authenticated using (creator_profile.owns_profile(profile_id));

drop policy if exists slug_history_owner_select on creator_profile.slug_history;
create policy slug_history_owner_select on creator_profile.slug_history
  for select to authenticated using (creator_profile.owns_profile(profile_id));

drop trigger if exists social_metrics_guard_verified on creator_profile.social_metrics;
create trigger social_metrics_guard_verified
  before insert or update of source on creator_profile.social_metrics
  for each row execute function creator_profile.guard_verified_source();

drop trigger if exists audience_insights_guard_verified on creator_profile.audience_insights;
create trigger audience_insights_guard_verified
  before insert or update of source on creator_profile.audience_insights
  for each row execute function creator_profile.guard_verified_source();

-- reserved_slugs: no client policies

revoke all on all tables in schema creator_profile from anon, authenticated, public;
grant select, insert, update, delete on
  creator_profile.profiles,
  creator_profile.social_accounts,
  creator_profile.social_metrics,
  creator_profile.audience_insights,
  creator_profile.portfolio_items,
  creator_profile.services,
  creator_profile.past_brands,
  creator_profile.testimonials
  to authenticated;
grant select, update on creator_profile.enquiries to authenticated;
grant select on creator_profile.page_views, creator_profile.ai_generations, creator_profile.slug_history
  to authenticated;
grant execute on function creator_profile.owns_profile(uuid) to authenticated;
grant usage, select on all sequences in schema creator_profile to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Public view: published profiles and visible fields only.
-- Hidden prices are NULL. Hidden services/items are excluded.
-- contact_email is exposed only when show_contact_email is true.
-- user_id is never exposed.
-- ---------------------------------------------------------------------
create or replace view creator_profile.public_pages
with (security_invoker = false) as
select
  p.slug,
  p.display_name,
  p.handle,
  p.headline,
  p.photo_path,
  p.photo_url,
  p.location,
  p.niches,
  case when creator_profile.section_shown(p.section_visibility, 'about') then p.bio end as bio,
  p.intro,
  p.availability,
  p.turnaround,
  p.usage_rights,
  case when p.show_contact_email then p.contact_email end as contact_email,
  case when creator_profile.section_shown(p.section_visibility, 'about') then p.about end as about,
  case
    when creator_profile.section_shown(p.section_visibility, 'capabilities') then p.ugc_capabilities
    else '{}'::text[]
  end as ugc_capabilities,
  p.layout_preset,
  p.section_visibility,
  p.section_order,
  p.is_demo,
  p.published_at,
  p.updated_at,
  (select coalesce(jsonb_agg(jsonb_build_object(
      'platform', sa.platform, 'profile_url', sa.profile_url, 'handle', sa.handle
    ) order by sa.sort_order), '[]'::jsonb)
     from creator_profile.social_accounts sa
    where sa.profile_id = p.id and sa.show_on_profile) as socials,
  case
    when creator_profile.section_shown(p.section_visibility, 'audience') then
      (select coalesce(jsonb_agg(jsonb_build_object(
          'platform', m.platform, 'metric_key', m.metric_key, 'metric_label', m.metric_label,
          'value_text', m.value_text, 'value_numeric', m.value_numeric,
          'source', m.source, 'source_note', m.source_note, 'as_of_date', m.as_of_date
        ) order by m.sort_order), '[]'::jsonb)
         from creator_profile.social_metrics m
        where m.profile_id = p.id and m.is_visible)
    else '[]'::jsonb
  end as metrics,
  case
    when creator_profile.section_shown(p.section_visibility, 'audience') then
      (select jsonb_build_object(
          'top_countries', a.top_countries, 'age_groups', a.age_groups,
          'gender_split', a.gender_split, 'source', a.source, 'as_of_date', a.as_of_date)
         from creator_profile.audience_insights a
        where a.profile_id = p.id and a.is_visible)
    else null
  end as audience,
  (select coalesce(jsonb_agg(jsonb_build_object(
      'id', i.id, 'media_type', i.media_type, 'media_url', i.media_url,
      'poster_url', i.poster_url, 'title', i.title, 'caption', i.caption,
      'category', i.category, 'tags', i.tags, 'brand_name', i.brand_name,
      'work_kind', i.work_kind, 'duration_seconds', i.duration_seconds
    ) order by i.sort_order), '[]'::jsonb)
     from creator_profile.portfolio_items i
    where i.profile_id = p.id and i.is_visible
      and (
        (i.media_type = 'image' and creator_profile.section_shown(p.section_visibility, 'photos'))
        or (i.media_type = 'video' and creator_profile.section_shown(p.section_visibility, 'videos'))
      )) as portfolio,
  case
    when creator_profile.section_shown(p.section_visibility, 'services') then
      (select coalesce(jsonb_agg(jsonb_build_object(
          'id', s.id, 'name', s.name, 'description', s.description,
          'deliverables', s.deliverables,
          'starting_price', case when s.rate_visibility = 'show_price' then s.starting_price end,
          'currency', case when s.rate_visibility = 'show_price' then s.currency end,
          'rate_visibility', s.rate_visibility,
          'turnaround', s.turnaround, 'usage_rights', s.usage_rights,
          'is_featured', s.is_featured
        ) order by s.sort_order), '[]'::jsonb)
         from creator_profile.services s
        where s.profile_id = p.id and s.is_visible and s.rate_visibility <> 'hidden')
    else '[]'::jsonb
  end as services,
  case
    when creator_profile.section_shown(p.section_visibility, 'brands') then
      (select coalesce(jsonb_agg(jsonb_build_object('brand_name', b.brand_name) order by b.sort_order), '[]'::jsonb)
         from creator_profile.past_brands b
        where b.profile_id = p.id and b.is_visible)
    else '[]'::jsonb
  end as brands,
  case
    when creator_profile.section_shown(p.section_visibility, 'testimonials') then
      (select coalesce(jsonb_agg(jsonb_build_object(
          'id', t.id, 'quote', t.quote, 'author_name', t.author_name,
          'author_role', t.author_role, 'brand_name', t.brand_name
        ) order by t.sort_order), '[]'::jsonb)
         from creator_profile.testimonials t
        where t.profile_id = p.id and t.is_visible)
    else '[]'::jsonb
  end as testimonials
from creator_profile.profiles p
where p.status = 'published';

create or replace view creator_profile.public_slug_redirects
with (security_invoker = false) as
select h.old_slug, p.slug as current_slug
from creator_profile.slug_history h
join creator_profile.profiles p on p.id = h.profile_id
where p.status = 'published' and h.old_slug <> p.slug;

revoke all on creator_profile.public_pages from public;
revoke all on creator_profile.public_slug_redirects from public;
grant select on creator_profile.public_pages to anon, authenticated, service_role;
grant select on creator_profile.public_slug_redirects to anon, authenticated, service_role;

grant all on all tables in schema creator_profile to service_role;
grant all on all sequences in schema creator_profile to service_role;
grant execute on all functions in schema creator_profile to service_role;
revoke all on function creator_profile.check_reserved_slug() from public, anon, authenticated;
revoke all on function creator_profile.record_slug_change() from public, anon, authenticated;
revoke all on function creator_profile.guard_verified_source() from public, anon, authenticated;
revoke all on function creator_profile.owns_profile(uuid) from public, anon;
grant execute on function creator_profile.owns_profile(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Storage buckets (Supabase only). Prefixed cp- so they never touch `avatars`.
-- Path convention: <auth.uid()>/<filename>
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
      ('cp-avatars', 'cp-avatars', true, 5242880,
        array['image/jpeg','image/png','image/webp']),
      ('cp-portfolio', 'cp-portfolio', true, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm']),
      ('cp-analytics-screenshots', 'cp-analytics-screenshots', false, 10485760,
        array['image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;

    drop policy if exists cp_storage_public_read on storage.objects;
    create policy cp_storage_public_read on storage.objects
      for select to anon, authenticated
      using (bucket_id in ('cp-avatars', 'cp-portfolio'));

    drop policy if exists cp_storage_owner_read_private on storage.objects;
    create policy cp_storage_owner_read_private on storage.objects
      for select to authenticated
      using (
        bucket_id = 'cp-analytics-screenshots'
        and (storage.foldername(name))[1] = auth.uid()::text
      );

    drop policy if exists cp_storage_owner_insert on storage.objects;
    create policy cp_storage_owner_insert on storage.objects
      for insert to authenticated
      with check (
        bucket_id in ('cp-avatars', 'cp-portfolio', 'cp-analytics-screenshots')
        and (storage.foldername(name))[1] = auth.uid()::text
      );

    drop policy if exists cp_storage_owner_update on storage.objects;
    create policy cp_storage_owner_update on storage.objects
      for update to authenticated
      using (
        bucket_id in ('cp-avatars', 'cp-portfolio', 'cp-analytics-screenshots')
        and (storage.foldername(name))[1] = auth.uid()::text
      );

    drop policy if exists cp_storage_owner_delete on storage.objects;
    create policy cp_storage_owner_delete on storage.objects
      for delete to authenticated
      using (
        bucket_id in ('cp-avatars', 'cp-portfolio', 'cp-analytics-screenshots')
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;
