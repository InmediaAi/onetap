import "server-only";
import { createAnonSchemaClient, createServerSupabase, createServiceClient } from "./supabase/server";
import { enquiryFromRow, profileFromDraft, profileFromPublicRow, suggestionsFrom } from "./map";
import { emptyProfile, type CreatorProfile, type Enquiry } from "./types";
import { normalizeFooter, normalizeOrder, normalizeVisibility } from "./format";
import { sanitizeLinks } from "./links";
import { flagsFromVisibility, withStoredFlags } from "./profile-flags";

function schemaClient() {
  return createServiceClient();
}

let v2Ready: boolean | null = null;

export async function dbSchemaReady(): Promise<boolean> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return false;
  const { error } = await client.from("public_pages").select("slug").limit(1);
  return !error;
}

export async function dbV2Ready(): Promise<boolean> {
  if (v2Ready != null) return v2Ready;
  const sb = await createServerSupabase();
  const client = sb ?? createServiceClient() ?? createAnonSchemaClient();
  if (!client) return false;
  const query = sb
    ? sb.schema("creator_profile").from("profiles").select("draft_payload").limit(1)
    : client.from("profiles").select("draft_payload").limit(1);
  const { error } = await query;
  v2Ready = !error;
  return v2Ready;
}

export async function dbSlugStatus(slug: string): Promise<string | null> {
  const client = createServiceClient() || createAnonSchemaClient();
  if (!client) return null;
  const { data } = await client.schema("creator_profile").from("profiles").select("status").eq("slug", slug).maybeSingle();
  const status = (data as { status?: string } | null)?.status;
  return status || null;
}

export async function dbGetPublic(slug: string): Promise<CreatorProfile | null> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return null;
  const { data, error } = await client.from("public_pages").select("*").eq("slug", slug).maybeSingle();
  if (error || !data) return null;
  return profileFromPublicRow(data as Record<string, unknown>);
}

export async function dbListPublic(limit = 12): Promise<
  { slug: string; displayName: string; photoUrl?: string; location?: string; niches: string[]; isDemo: boolean }[]
> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return [];
  const { data, error } = await client
    .from("public_pages")
    .select("slug, display_name, photo_url, location, niches, is_demo, published_at")
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map((row) => ({
    slug: typeof row.slug === "string" ? row.slug : "",
    displayName: typeof row.display_name === "string" ? row.display_name : "",
    photoUrl: typeof row.photo_url === "string" && row.photo_url ? row.photo_url : undefined,
    location: typeof row.location === "string" && row.location ? row.location : undefined,
    niches: Array.isArray(row.niches) ? (row.niches as string[]) : [],
    isDemo: Boolean(row.is_demo),
  })).filter((row) => row.slug);
}

export async function dbSlugTaken(slug: string): Promise<boolean> {
  const client = createServiceClient() || createAnonSchemaClient();
  if (!client) return false;
  const { data } = await client.from("profiles").select("id").eq("slug", slug).maybeSingle();
  if (data) return true;
  const redirect = await dbRedirect(slug);
  return Boolean(redirect);
}

export async function dbRedirect(slug: string): Promise<string | null> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return null;
  const { data } = await client.from("public_slug_redirects").select("current_slug").eq("old_slug", slug).maybeSingle();
  const current = data && typeof data === "object" ? String((data as { current_slug?: string }).current_slug || "") : "";
  return current && current !== slug ? current : null;
}

function mapOwnerRow(
  row: Record<string, unknown>,
  userId: string,
  extras: {
    socials: Record<string, unknown>[];
    metrics: Record<string, unknown>[];
    portfolio: Record<string, unknown>[];
    services: Record<string, unknown>[];
    brands: Record<string, unknown>[];
    testimonials: Record<string, unknown>[];
    caseStudies: Record<string, unknown>[];
    audience: Record<string, unknown> | null;
    links?: Record<string, unknown>[];
  },
): CreatorProfile {
  const photos: CreatorProfile["photos"] = [];
  const videos: CreatorProfile["videos"] = [];
  for (const item of extras.portfolio) {
    const mapped = {
      id: String(item.id),
      mediaType: item.media_type === "video" ? ("video" as const) : ("image" as const),
      mediaUrl: String(item.media_url || ""),
      posterUrl: item.poster_url ? String(item.poster_url) : undefined,
      title: item.title ? String(item.title) : undefined,
      caption: item.caption ? String(item.caption) : undefined,
      category: item.category ? String(item.category) : undefined,
      tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
      brandName: item.brand_name ? String(item.brand_name) : undefined,
      workKind:
        item.work_kind === "paid" || item.work_kind === "gifted" || item.work_kind === "sample"
          ? (item.work_kind as CreatorProfile["photos"][number]["workKind"])
          : undefined,
      durationSeconds: typeof item.duration_seconds === "number" ? item.duration_seconds : undefined,
      visible: item.is_visible !== false,
      sourceNote: item.source_note ? String(item.source_note) : undefined,
      permalink: item.permalink ? String(item.permalink) : undefined,
      instagramMediaId: item.instagram_media_id ? String(item.instagram_media_id) : undefined,
    };
    if (mapped.mediaType === "video") videos.push(mapped);
    else photos.push(mapped);
  }
  const ugc = Array.isArray(row.ugc_capabilities) ? (row.ugc_capabilities as string[]) : [];
  const live = emptyProfile({
    id: String(row.id),
    userId,
    slug: String(row.slug || ""),
    status: String(row.status || "draft") as CreatorProfile["status"],
    displayName: String(row.display_name || ""),
    handle: row.handle ? String(row.handle) : undefined,
    headline: row.headline ? String(row.headline) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    location: row.location ? String(row.location) : undefined,
    languages: Array.isArray(row.languages) ? (row.languages as string[]) : [],
    niches: Array.isArray(row.niches) ? (row.niches as string[]) : [],
    bio: row.bio ? String(row.bio) : undefined,
    intro: row.intro ? String(row.intro) : undefined,
    availability: (row.availability as CreatorProfile["availability"]) || "",
    turnaround: row.turnaround ? String(row.turnaround) : undefined,
    usageRights: row.usage_rights ? String(row.usage_rights) : undefined,
    contactEmail: row.contact_email ? String(row.contact_email) : undefined,
    showContactEmail: Boolean(row.show_contact_email),
    about: row.about ? String(row.about) : undefined,
    ugcCapabilities: ugc,
    capabilities:
      row.capabilities && typeof row.capabilities === "object"
        ? (row.capabilities as CreatorProfile["capabilities"])
        : { categories: ugc.join(", ") },
    ctaPrimary: row.cta_primary ? String(row.cta_primary) : undefined,
    ctaSecondary: row.cta_secondary ? String(row.cta_secondary) : undefined,
    layoutPreset: row.layout_preset === "sponsored_posts" ? "sponsored_posts" : "portfolio_first",
    sectionVisibility: normalizeVisibility(row.section_visibility),
    sectionOrder: normalizeOrder(row.section_order),
    socials: extras.socials.map((item) => ({
      id: item.id ? String(item.id) : undefined,
      platform: String(item.platform || "other") as CreatorProfile["socials"][number]["platform"],
      url: String(item.profile_url || item.url || ""),
      handle: item.handle ? String(item.handle) : undefined,
      label: item.label ? String(item.label) : undefined,
    })),
    metrics: extras.metrics.map((item) => ({
      id: String(item.id),
      platform: (item.platform ? String(item.platform) : "") as CreatorProfile["metrics"][number]["platform"],
      key: String(item.metric_key || ""),
      label: String(item.metric_label || item.metric_key || ""),
      value: String(item.value_text || item.value_numeric || ""),
      source: String(item.source || "self_reported") as CreatorProfile["metrics"][number]["source"],
      sourceNote: item.source_note ? String(item.source_note) : undefined,
      asOf: String(item.as_of_date || ""),
      visible: item.is_visible !== false,
    })),
    audience: extras.audience
      ? {
          topCountries: Array.isArray(extras.audience.top_countries)
            ? (extras.audience.top_countries as { name: string; percent?: number }[])
            : undefined,
          ageGroups: Array.isArray(extras.audience.age_groups)
            ? (extras.audience.age_groups as { range: string; percent?: number }[])
            : undefined,
          genderSplit: Array.isArray(extras.audience.gender_split)
            ? (extras.audience.gender_split as { label: string; percent?: number }[])
            : undefined,
          source: String(extras.audience.source || "self_reported") as NonNullable<CreatorProfile["audience"]>["source"],
          asOf: String(extras.audience.as_of_date || ""),
        }
      : null,
    photos,
    videos,
    brands: extras.brands.map((item) => String(item.brand_name || "")).filter(Boolean),
    testimonials: extras.testimonials.map((item) => ({
      id: String(item.id),
      quote: String(item.quote || ""),
      authorName: item.author_name ? String(item.author_name) : undefined,
      authorRole: item.author_role ? String(item.author_role) : undefined,
      brandName: item.brand_name ? String(item.brand_name) : undefined,
      visible: item.is_visible !== false,
    })),
    caseStudies: extras.caseStudies.map((item) => ({
      id: String(item.id),
      brandName: String(item.brand_name || ""),
      title: item.title ? String(item.title) : undefined,
      summary: item.summary ? String(item.summary) : undefined,
      result: item.result ? String(item.result) : undefined,
      tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
      imageUrl: item.image_url ? String(item.image_url) : undefined,
      visible: item.is_visible !== false,
    })),
    services: extras.services.map((item) => ({
      id: String(item.id),
      name: String(item.name || ""),
      description: item.description ? String(item.description) : undefined,
      deliverables: item.deliverables ? String(item.deliverables) : undefined,
      format: item.format ? String(item.format) : undefined,
      startingPrice: item.starting_price == null ? null : Number(item.starting_price),
      currency: String(item.currency || "USD"),
      rateVisibility: String(item.rate_visibility || "on_request") as CreatorProfile["services"][number]["rateVisibility"],
      turnaround: item.turnaround ? String(item.turnaround) : undefined,
      featured: Boolean(item.is_featured),
      visible: item.is_visible !== false,
      group: item.service_group === "ugc" || item.service_group === "sponsored" || item.service_group === "addon" ? item.service_group : undefined,
    })),
    suggestions: suggestionsFrom(row.draft_suggestions),
    footer: normalizeFooter(row.footer_links),
    ...flagsFromVisibility(row.section_visibility, String(row.status || ""), row.showcase_done, row.rates_hidden),
    publishedAt: row.published_at ? String(row.published_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  });
  if (row.draft_payload) {
    const draft = profileFromDraft(row.draft_payload, live);
    return { ...draft, status: live.status, publishedAt: live.publishedAt, hasUnpublishedChanges: true, showcaseDone: live.showcaseDone };
  }
  return live;
}

export async function dbGetOwner(userId: string): Promise<CreatorProfile | null> {
  const sb = await createServerSupabase();
  const client = sb ?? schemaClient();
  if (!client) return null;
  const query = client.schema("creator_profile").from("profiles").select("*").eq("user_id", userId).maybeSingle();
  const { data, error } = await query;
  if (error || !data) return null;
  const row = data as Record<string, unknown>;
  const profileId = String(row.id);
  const [socials, metrics, portfolio, services, brands, testimonials, caseStudies, audience, links] = await Promise.all([
    client.schema("creator_profile").from("social_accounts").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("social_metrics").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("portfolio_items").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("services").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("past_brands").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("testimonials").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("case_studies").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("audience_insights").select("*").eq("profile_id", profileId).maybeSingle(),
    client.schema("creator_profile").from("profile_links").select("*").eq("profile_id", profileId).order("sort_order"),
  ]);
  const linkRows = (links.error ? [] : links.data ?? []) as Record<string, unknown>[];
  return mapOwnerRow(row, userId, {
    socials: (linkRows.length ? linkRows : socials.data ?? []) as Record<string, unknown>[],
    metrics: (metrics.data ?? []) as Record<string, unknown>[],
    portfolio: (portfolio.data ?? []) as Record<string, unknown>[],
    services: (services.data ?? []) as Record<string, unknown>[],
    brands: (brands.data ?? []) as Record<string, unknown>[],
    testimonials: (testimonials.data ?? []) as Record<string, unknown>[],
    caseStudies: (caseStudies.error ? [] : caseStudies.data ?? []) as Record<string, unknown>[],
    audience: (audience.data as Record<string, unknown> | null) ?? null,
    links: (links.error ? [] : links.data ?? []) as Record<string, unknown>[],
  });
}

async function writeLive(userId: string, profile: CreatorProfile, existingId?: string): Promise<string> {
  const sb = await createServerSupabase();
  if (!sb) throw new Error("Sign in to save.");
  const client = sb.schema("creator_profile");
  const v2 = await dbV2Ready();
  const payload: Record<string, unknown> = {
    user_id: userId,
    slug: profile.slug,
    status: profile.status,
    display_name: profile.displayName,
    handle: profile.handle || null,
    headline: profile.headline || null,
    photo_url: profile.photoUrl || null,
    location: profile.location || null,
    niches: profile.niches,
    bio: profile.bio || null,
    intro: profile.intro || null,
    availability: profile.availability || null,
    turnaround: profile.turnaround || null,
    usage_rights: profile.usageRights || null,
    contact_email: profile.contactEmail || null,
    show_contact_email: Boolean(profile.showContactEmail),
    about: profile.about || null,
    ugc_capabilities: profile.ugcCapabilities,
    layout_preset: profile.layoutPreset,
    section_visibility: withStoredFlags(profile).sectionVisibility,
    section_order: profile.sectionOrder,
    draft_suggestions: profile.suggestions ?? [],
    published_at: profile.status === "published" ? profile.publishedAt || new Date().toISOString() : profile.publishedAt,
  };
  if (v2) {
    payload.languages = profile.languages || [];
    payload.capabilities = profile.capabilities || {};
    payload.cta_primary = profile.ctaPrimary || null;
    payload.cta_secondary = profile.ctaSecondary || null;
    payload.footer_links = profile.footer || {};
    payload.showcase_done = Boolean(profile.showcaseDone);
    payload.rates_hidden = Boolean(profile.ratesHidden);
    payload.draft_payload = null;
    payload.draft_updated_at = null;
  }
  let profileId = existingId;
  if (existingId) {
    let { error } = await client.from("profiles").update(payload).eq("id", existingId);
    if (error && /rates_hidden/i.test(error.message)) {
      delete payload.rates_hidden;
      ({ error } = await client.from("profiles").update(payload).eq("id", existingId));
    }
    if (error) throw new Error(error.message);
  } else {
    let { data, error } = await client.from("profiles").insert(payload).select("id").single();
    if (error && /rates_hidden/i.test(error.message)) {
      delete payload.rates_hidden;
      ({ data, error } = await client.from("profiles").insert(payload).select("id").single());
    }
    if (error || !data) throw new Error(error?.message || "Could not create the profile.");
    profileId = String((data as { id: string }).id);
  }
  if (!profileId) throw new Error("Could not save the profile.");

  const links = sanitizeLinks(profile.socials);
  await client.from("social_accounts").delete().eq("profile_id", profileId);
  const legacyPlatforms = new Set(["instagram", "tiktok", "youtube", "x", "threads", "other"]);
  const legacy = [];
  const seen = new Set<string>();
  for (const item of links) {
    const platform = legacyPlatforms.has(item.platform) ? item.platform : "other";
    if (seen.has(platform)) continue;
    seen.add(platform);
    legacy.push(item);
  }
  if (legacy.length) {
    await client.from("social_accounts").insert(
      legacy.map((item, index) => ({
        profile_id: profileId,
        platform: legacyPlatforms.has(item.platform) ? item.platform : "other",
        profile_url: item.url,
        handle: item.handle || null,
        sort_order: index,
      })),
    );
  }
  if (v2) {
    await client.from("profile_links").delete().eq("profile_id", profileId);
    if (links.length) {
      await client.from("profile_links").insert(
        links.map((item, index) => ({
          profile_id: profileId,
          url: item.url,
          platform: item.platform,
          label: item.label || null,
          handle: item.handle || null,
          sort_order: index,
        })),
      );
    }
  }
  await client.from("social_metrics").delete().eq("profile_id", profileId);
  const metrics = profile.metrics.filter((item) => item.source !== "verified_connected_account" && item.value);
  if (metrics.length) {
    await client.from("social_metrics").insert(
      metrics.map((item, index) => ({
        profile_id: profileId,
        platform: item.platform || null,
        metric_key: item.key || item.label,
        metric_label: item.label,
        value_text: item.value,
        source: item.source === "public_info" ? "public_info" : "self_reported",
        source_note: item.sourceNote || null,
        as_of_date: item.asOf || new Date().toISOString().slice(0, 10),
        is_visible: item.visible !== false,
        sort_order: index,
      })),
    );
  }
  await client.from("portfolio_items").delete().eq("profile_id", profileId);
  const media = [...profile.photos, ...profile.videos];
  if (media.length) {
    await client.from("portfolio_items").insert(
      media.map((item, index) => {
        const row: Record<string, unknown> = {
          profile_id: profileId,
          media_type: item.mediaType,
          media_url: item.mediaUrl,
          poster_url: item.posterUrl || null,
          title: item.title || null,
          caption: item.caption || null,
          category: item.category || null,
          tags: item.tags || [],
          brand_name: item.brandName || null,
          work_kind: item.workKind || null,
          duration_seconds: item.durationSeconds ?? null,
          is_visible: item.visible !== false,
          sort_order: index,
        };
        if (v2) {
          row.source_note = item.sourceNote || null;
          row.permalink = item.permalink || null;
          row.instagram_media_id = item.instagramMediaId || null;
        }
        return row;
      }),
    );
  }
  await client.from("services").delete().eq("profile_id", profileId);
  if (profile.services.length) {
    const rows = profile.services.map((item, index) => {
        const row: Record<string, unknown> = {
          profile_id: profileId,
          name: item.name,
          description: item.description || null,
          deliverables: item.deliverables || null,
          format: item.format || null,
          starting_price: item.startingPrice ?? null,
          currency: item.currency || "USD",
          rate_visibility: item.rateVisibility,
          turnaround: item.turnaround || null,
          usage_rights: item.usageRights || null,
          is_featured: Boolean(item.featured) && index === profile.services.findIndex((svc) => svc.featured),
          is_visible: item.visible !== false,
          sort_order: index,
        };
        if (v2) row.service_group = item.group || null;
        return row;
    });
    const inserted = await client.from("services").insert(rows);
    if (inserted.error && /format/i.test(inserted.error.message)) {
      await client.from("services").insert(rows.map(({ format: _format, ...row }) => row));
    } else if (inserted.error) {
      throw new Error(inserted.error.message);
    }
  }
  await client.from("past_brands").delete().eq("profile_id", profileId);
  if (profile.brands.length) {
    await client.from("past_brands").insert(
      profile.brands.map((brand, index) => ({ profile_id: profileId, brand_name: brand, sort_order: index })),
    );
  }
  await client.from("testimonials").delete().eq("profile_id", profileId);
  if (profile.testimonials.length) {
    await client.from("testimonials").insert(
      profile.testimonials.map((item, index) => ({
        profile_id: profileId,
        quote: item.quote,
        author_name: item.authorName || null,
        author_role: item.authorRole || null,
        brand_name: item.brandName || null,
        is_visible: item.visible !== false,
        sort_order: index,
      })),
    );
  }
  if (v2) {
    await client.from("case_studies").delete().eq("profile_id", profileId);
    if (profile.caseStudies?.length) {
      await client.from("case_studies").insert(
        profile.caseStudies.map((item, index) => ({
          profile_id: profileId,
          brand_name: item.brandName,
          title: item.title || null,
          summary: item.summary || null,
          result: item.result || null,
          tags: item.tags || [],
          image_url: item.imageUrl || null,
          is_visible: item.visible !== false,
          sort_order: index,
        })),
      );
    }
    if (profile.audience) {
      await client.from("audience_insights").upsert(
        {
          profile_id: profileId,
          top_countries: profile.audience.topCountries || null,
          age_groups: profile.audience.ageGroups || null,
          gender_split: profile.audience.genderSplit || null,
          source: profile.audience.source === "public_info" ? "public_info" : "self_reported",
          as_of_date: profile.audience.asOf || new Date().toISOString().slice(0, 10),
          is_visible: true,
        },
        { onConflict: "profile_id" },
      );
    }
  }
  return profileId;
}

export async function dbSaveOwner(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const existing = await dbGetOwner(userId);
  await writeLive(userId, profile, existing?.id);
  const saved = await dbGetOwner(userId);
  if (!saved) throw new Error("Saved, but the profile could not be reloaded.");
  return saved;
}

export async function dbSaveDraft(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const v2 = await dbV2Ready();
  if (!v2) return dbSaveOwner(userId, profile);
  const sb = await createServerSupabase();
  if (!sb) throw new Error("Sign in to save.");
  const existing = await dbGetOwner(userId);
  if (!existing) {
    await writeLive(userId, { ...profile, status: "draft" });
    return (await dbGetOwner(userId)) as CreatorProfile;
  }
  const { error } = await sb
    .schema("creator_profile")
    .from("profiles")
    .update({
      draft_payload: { ...profile, userId, id: existing.id, status: existing.status },
      draft_updated_at: new Date().toISOString(),
      slug: profile.slug || existing.slug,
    })
    .eq("id", existing.id);
  if (error) throw new Error(error.message);
  const saved = await dbGetOwner(userId);
  if (!saved) throw new Error("Saved, but the profile could not be reloaded.");
  return saved;
}

export async function dbPublishOwner(userId: string): Promise<CreatorProfile> {
  const current = await dbGetOwner(userId);
  if (!current) throw new Error("No profile yet.");
  const next = {
    ...current,
    status: "published" as const,
    publishedAt: new Date().toISOString(),
    hasUnpublishedChanges: false,
    showcaseDone: true,
  };
  return dbSaveOwner(userId, next);
}

export async function dbInsertEnquiry(slug: string, enquiry: Omit<Enquiry, "id" | "status" | "createdAt">) {
  const service = createServiceClient();
  if (!service) throw new Error("Enquiries are not configured.");
  const { data } = await service.from("profiles").select("id,status").eq("slug", slug).maybeSingle();
  const row = data as { id?: string; status?: string } | null;
  if (!row?.id || row.status !== "published") throw new Error("That profile is not accepting briefs.");
  const { error } = await service.from("enquiries").insert({
    profile_id: row.id,
    brand_name: enquiry.brandName,
    contact_name: enquiry.contactName || null,
    work_email: enquiry.workEmail,
    campaign_type: enquiry.campaignType || null,
    budget_range: enquiry.budgetRange || null,
    message: enquiry.message,
    source: enquiry.source || null,
  });
  if (error) throw new Error(error.message);
}

export async function dbListEnquiries(userId: string): Promise<Enquiry[]> {
  const profile = await dbGetOwner(userId);
  if (!profile) return [];
  const sb = await createServerSupabase();
  if (!sb) return [];
  const { data } = await sb.schema("creator_profile").from("enquiries").select("*").eq("profile_id", profile.id).order("created_at", { ascending: false });
  return ((data ?? []) as Record<string, unknown>[]).map(enquiryFromRow);
}

export async function dbUpdateEnquiry(userId: string, id: string, status: Enquiry["status"]) {
  const profile = await dbGetOwner(userId);
  if (!profile) return;
  const sb = await createServerSupabase();
  if (!sb) return;
  await sb.schema("creator_profile").from("enquiries").update({ status }).eq("id", id).eq("profile_id", profile.id);
}

export async function dbRecordView(slug: string, source?: string) {
  const service = createServiceClient();
  if (!service) return;
  const { data } = await service.from("profiles").select("id,status").eq("slug", slug).maybeSingle();
  const row = data as { id?: string; status?: string } | null;
  if (!row?.id || row.status !== "published") return;
  await service.from("page_views").insert({ profile_id: row.id, source: source || null });
}

export async function dbViewCount(userId: string): Promise<number> {
  const profile = await dbGetOwner(userId);
  if (!profile) return 0;
  const sb = await createServerSupabase();
  if (!sb) return 0;
  const { count } = await sb
    .schema("creator_profile")
    .from("page_views")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", profile.id);
  return count ?? 0;
}
