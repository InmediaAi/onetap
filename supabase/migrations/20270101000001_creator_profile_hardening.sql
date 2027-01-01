-- Additive hardening for creator_profile.
-- Safe to run after 20270101000000_creator_profile.sql.
-- Does not touch public schema objects, auth triggers, or existing buckets.
-- DO NOT apply to the live Supabase project until Mitul approves.

-- Reserved-slug checks must see reserved_slugs and slug_history even though
-- client roles cannot read those tables.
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

create or replace function creator_profile.record_slug_change()
returns trigger
language plpgsql
security definer
set search_path = creator_profile, pg_temp
as $$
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

revoke all on function creator_profile.record_slug_change() from public, anon, authenticated;

create or replace function creator_profile.owns_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = creator_profile, pg_temp
as $$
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

drop trigger if exists social_metrics_guard_verified on creator_profile.social_metrics;
create trigger social_metrics_guard_verified
  before insert or update of source on creator_profile.social_metrics
  for each row execute function creator_profile.guard_verified_source();

drop trigger if exists audience_insights_guard_verified on creator_profile.audience_insights;
create trigger audience_insights_guard_verified
  before insert or update of source on creator_profile.audience_insights
  for each row execute function creator_profile.guard_verified_source();

drop policy if exists social_metrics_owner_all on creator_profile.social_metrics;
create policy social_metrics_owner_all on creator_profile.social_metrics
  for all to authenticated
  using (creator_profile.owns_profile(profile_id))
  with check (
    creator_profile.owns_profile(profile_id)
    and source is distinct from 'verified_connected_account'
  );

drop policy if exists audience_insights_owner_all on creator_profile.audience_insights;
create policy audience_insights_owner_all on creator_profile.audience_insights
  for all to authenticated
  using (creator_profile.owns_profile(profile_id))
  with check (
    creator_profile.owns_profile(profile_id)
    and source is distinct from 'verified_connected_account'
  );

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
          'source', m.source, 'as_of_date', m.as_of_date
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

revoke all on creator_profile.public_pages from public;
grant select on creator_profile.public_pages to anon, authenticated, service_role;

grant execute on function creator_profile.check_reserved_slug() to service_role;
grant execute on function creator_profile.record_slug_change() to service_role;
grant execute on function creator_profile.guard_verified_source() to service_role;
