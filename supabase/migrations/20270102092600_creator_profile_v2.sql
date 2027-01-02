-- OneTap Creator Profile v2 — additive only.
-- DO NOT apply this file from the agent. Mitul applies it after review.
-- Existing creator_profile tables, RLS, and storage buckets stay in place.
-- Rollback notes: drop the new case_studies table and the added columns if needed.
-- The public_pages view is replaced so new public fields can be read; hidden
-- prices, drafts, and user_id stay excluded.

-- ---------------------------------------------------------------------
-- Profile fields used by the editorial page
-- ---------------------------------------------------------------------
alter table creator_profile.profiles
  add column if not exists languages text[] not null default '{}',
  add column if not exists capabilities jsonb not null default '{}'::jsonb,
  add column if not exists cta_primary text,
  add column if not exists cta_secondary text,
  add column if not exists footer_links jsonb not null default '{
    "privacyHref": "/privacy",
    "termsHref": "/terms",
    "reportHref": "mailto:privacy@onetapatelier.com?subject=Report%20a%20creator%20profile",
    "extraLinks": []
  }'::jsonb,
  add column if not exists showcase_done boolean not null default false,
  add column if not exists draft_payload jsonb,
  add column if not exists draft_updated_at timestamptz;

alter table creator_profile.portfolio_items
  add column if not exists source_note text,
  add column if not exists permalink text,
  add column if not exists instagram_media_id text;

alter table creator_profile.services
  add column if not exists service_group text
    check (service_group is null or service_group in ('ugc', 'sponsored', 'addon'));

-- Up to 10 social/shop links. Kept separate from social_accounts so a creator
-- can add Pinterest, LTK, a shop, or two custom URLs without the old
-- one-row-per-platform unique constraint.
create table if not exists creator_profile.profile_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  url text not null check (url ~ '^https://'),
  platform text not null default 'custom',
  label text,
  handle text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profile_links_profile_idx
  on creator_profile.profile_links (profile_id, sort_order);

drop trigger if exists profile_links_updated_at on creator_profile.profile_links;
create trigger profile_links_updated_at
  before update on creator_profile.profile_links
  for each row execute function creator_profile.set_updated_at();

create or replace function creator_profile.guard_link_limit()
returns trigger
language plpgsql
set search_path = creator_profile, pg_temp
as $$
begin
  if (
    select count(*) from creator_profile.profile_links
    where profile_id = new.profile_id
  ) >= 10 then
    raise exception 'A profile can have at most 10 links';
  end if;
  return new;
end $$;

drop trigger if exists profile_links_limit on creator_profile.profile_links;
create trigger profile_links_limit
  before insert on creator_profile.profile_links
  for each row execute function creator_profile.guard_link_limit();

alter table creator_profile.profile_links enable row level security;

drop policy if exists profile_links_owner_all on creator_profile.profile_links;
create policy profile_links_owner_all on creator_profile.profile_links
  for all to authenticated
  using (creator_profile.owns_profile(profile_id))
  with check (creator_profile.owns_profile(profile_id));

revoke all on creator_profile.profile_links from anon, authenticated, public;
grant select, insert, update, delete on creator_profile.profile_links to authenticated;
grant all on creator_profile.profile_links to service_role;
revoke all on function creator_profile.guard_link_limit() from public, anon, authenticated;

-- Expand default section keys for new profiles. Existing rows keep their arrays.
alter table creator_profile.profiles
  alter column section_visibility set default '{
    "brands": true, "photos": true, "videos": true, "gallery": true,
    "capabilities": true, "audience": true, "caseStudies": true,
    "testimonials": true, "services": true, "about": true, "enquire": true
  }'::jsonb;

alter table creator_profile.profiles
  alter column section_order set default array[
    'brands','videos','photos','gallery','capabilities','audience',
    'caseStudies','testimonials','services','about','enquire'
  ];

-- ---------------------------------------------------------------------
-- Case studies
-- ---------------------------------------------------------------------
create table if not exists creator_profile.case_studies (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references creator_profile.profiles (id) on delete cascade,
  brand_name text not null,
  title text,
  summary text,
  result text,
  tags text[] not null default '{}',
  image_url text,
  is_visible boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists case_studies_profile_idx
  on creator_profile.case_studies (profile_id, is_visible, sort_order);

drop trigger if exists case_studies_updated_at on creator_profile.case_studies;
create trigger case_studies_updated_at
  before update on creator_profile.case_studies
  for each row execute function creator_profile.set_updated_at();

alter table creator_profile.case_studies enable row level security;

drop policy if exists case_studies_owner_all on creator_profile.case_studies;
create policy case_studies_owner_all on creator_profile.case_studies
  for all to authenticated
  using (creator_profile.owns_profile(profile_id))
  with check (creator_profile.owns_profile(profile_id));

revoke all on creator_profile.case_studies from anon, authenticated, public;
grant select, insert, update, delete on creator_profile.case_studies to authenticated;
grant all on creator_profile.case_studies to service_role;
grant usage, select on all sequences in schema creator_profile to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Public view: published rows only. Draft payload is never exposed.
-- Metrics stay visible even when the audience section is hidden, so the
-- hero stats bar can still show labelled numbers.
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
  p.languages,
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
  case
    when creator_profile.section_shown(p.section_visibility, 'capabilities') then p.capabilities
    else '{}'::jsonb
  end as capabilities,
  p.cta_primary,
  p.cta_secondary,
  p.layout_preset,
  p.section_visibility,
  p.section_order,
  p.footer_links,
  p.is_demo,
  p.published_at,
  p.updated_at,
  coalesce(
    (select jsonb_agg(jsonb_build_object(
        'id', l.id, 'platform', l.platform, 'profile_url', l.url,
        'handle', l.handle, 'label', l.label
      ) order by l.sort_order)
       from creator_profile.profile_links l
      where l.profile_id = p.id),
    (select coalesce(jsonb_agg(jsonb_build_object(
        'platform', sa.platform, 'profile_url', sa.profile_url, 'handle', sa.handle
      ) order by sa.sort_order), '[]'::jsonb)
       from creator_profile.social_accounts sa
      where sa.profile_id = p.id and sa.show_on_profile)
  ) as socials,
  (select coalesce(jsonb_agg(jsonb_build_object(
      'platform', m.platform, 'metric_key', m.metric_key, 'metric_label', m.metric_label,
      'value_text', m.value_text, 'value_numeric', m.value_numeric,
      'source', m.source, 'source_note', m.source_note, 'as_of_date', m.as_of_date
    ) order by m.sort_order), '[]'::jsonb)
     from creator_profile.social_metrics m
    where m.profile_id = p.id and m.is_visible) as metrics,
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
      'work_kind', i.work_kind, 'duration_seconds', i.duration_seconds,
      'source_note', i.source_note, 'permalink', i.permalink
    ) order by i.sort_order), '[]'::jsonb)
     from creator_profile.portfolio_items i
    where i.profile_id = p.id and i.is_visible
      and (
        (i.media_type = 'image' and (
          creator_profile.section_shown(p.section_visibility, 'photos')
          or creator_profile.section_shown(p.section_visibility, 'gallery')
        ))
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
          'is_featured', s.is_featured, 'service_group', s.service_group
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
  end as testimonials,
  case
    when creator_profile.section_shown(p.section_visibility, 'caseStudies')
      or creator_profile.section_shown(p.section_visibility, 'case_studies') then
      (select coalesce(jsonb_agg(jsonb_build_object(
          'id', c.id, 'brand_name', c.brand_name, 'title', c.title,
          'summary', c.summary, 'result', c.result, 'tags', c.tags,
          'image_url', c.image_url
        ) order by c.sort_order), '[]'::jsonb)
         from creator_profile.case_studies c
        where c.profile_id = p.id and c.is_visible)
    else '[]'::jsonb
  end as case_studies
from creator_profile.profiles p
where p.status = 'published';

revoke all on creator_profile.public_pages from public;
grant select on creator_profile.public_pages to anon, authenticated, service_role;
