import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { createServerSupabase } from "@/lib/supabase/ssr-server";
import type { CreatorProfile, Enquiry } from "./types";
import { emptyProfile } from "./types";
import { mapPublicRow } from "./map";
import { isValidSlug, slugify } from "./format";

let schemaReady: boolean | null = null;

export async function creatorSchemaReady(): Promise<boolean> {
  if (schemaReady != null) return schemaReady;
  const db = createServiceClient();
  if (!db) {
    schemaReady = false;
    return false;
  }
  const { error } = await db.schema("creator_profile").from("profiles").select("id").limit(1);
  schemaReady = !error;
  return schemaReady;
}

export async function dbGetPublic(slug: string): Promise<CreatorProfile | null> {
  const db = createServiceClient() ?? null;
  if (!db) return null;
  const { data, error } = await db
    .schema("creator_profile")
    .from("public_pages")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  return mapPublicRow(data as Record<string, unknown>);
}

export async function dbRedirect(oldSlug: string): Promise<string | null> {
  const db = createServiceClient();
  if (!db) return null;
  const { data } = await db
    .schema("creator_profile")
    .from("public_slug_redirects")
    .select("current_slug")
    .eq("old_slug", oldSlug)
    .maybeSingle();
  return (data?.current_slug as string | undefined) ?? null;
}

async function assembleOwner(profileId: string, userId: string): Promise<CreatorProfile | null> {
  const sb = await createServerSupabase();
  if (!sb) return null;
  const schema = sb.schema("creator_profile");
  const { data: p } = await schema.from("profiles").select("*").eq("id", profileId).eq("user_id", userId).maybeSingle();
  if (!p) return null;

  const [socials, metrics, audience, portfolio, services, brands, testimonials] = await Promise.all([
    schema.from("social_accounts").select("*").eq("profile_id", profileId).order("sort_order"),
    schema.from("social_metrics").select("*").eq("profile_id", profileId).order("sort_order"),
    schema.from("audience_insights").select("*").eq("profile_id", profileId).maybeSingle(),
    schema.from("portfolio_items").select("*").eq("profile_id", profileId).order("sort_order"),
    schema.from("services").select("*").eq("profile_id", profileId).order("sort_order"),
    schema.from("past_brands").select("*").eq("profile_id", profileId).order("sort_order"),
    schema.from("testimonials").select("*").eq("profile_id", profileId).order("sort_order"),
  ]);

  const photos = [];
  const videos = [];
  for (const item of portfolio.data ?? []) {
    const mapped = {
      id: item.id as string,
      mediaType: item.media_type as "image" | "video",
      mediaUrl: (item.media_url as string) ?? "",
      posterUrl: (item.poster_url as string) ?? undefined,
      title: (item.title as string) ?? undefined,
      caption: (item.caption as string) ?? undefined,
      category: (item.category as string) ?? undefined,
      tags: (item.tags as string[]) ?? [],
      brandName: (item.brand_name as string) ?? undefined,
      workKind: item.work_kind as CreatorProfile["photos"][number]["workKind"],
      durationSeconds: (item.duration_seconds as number) ?? undefined,
      visible: item.is_visible !== false,
    };
    if (mapped.mediaType === "video") videos.push(mapped);
    else photos.push(mapped);
  }

  return emptyProfile({
    id: p.id as string,
    userId,
    slug: p.slug as string,
    status: p.status as CreatorProfile["status"],
    isDemo: Boolean(p.is_demo),
    displayName: (p.display_name as string) ?? "",
    handle: (p.handle as string) ?? undefined,
    headline: (p.headline as string) ?? undefined,
    photoUrl: (p.photo_url as string) ?? undefined,
    location: (p.location as string) ?? undefined,
    niches: (p.niches as string[]) ?? [],
    bio: (p.bio as string) ?? undefined,
    intro: (p.intro as string) ?? undefined,
    availability: (p.availability as CreatorProfile["availability"]) ?? "",
    turnaround: (p.turnaround as string) ?? undefined,
    usageRights: (p.usage_rights as string) ?? undefined,
    contactEmail: (p.contact_email as string) ?? undefined,
    showContactEmail: Boolean(p.show_contact_email),
    about: (p.about as string) ?? undefined,
    ugcCapabilities: (p.ugc_capabilities as string[]) ?? [],
    layoutPreset: p.layout_preset === "sponsored_posts" ? "sponsored_posts" : "portfolio_first",
    sectionVisibility: (p.section_visibility as CreatorProfile["sectionVisibility"]) ?? undefined,
    sectionOrder: (p.section_order as CreatorProfile["sectionOrder"]) ?? undefined,
    socials: (socials.data ?? []).map((s) => ({
      platform: s.platform,
      url: s.profile_url,
      handle: s.handle ?? undefined,
    })),
    metrics: (metrics.data ?? []).map((m) => ({
      id: m.id,
      platform: m.platform ?? "",
      key: m.metric_key,
      label: m.metric_label ?? m.metric_key,
      value: m.value_text ?? (m.value_numeric != null ? String(m.value_numeric) : ""),
      source: m.source,
      asOf: m.as_of_date,
      visible: m.is_visible !== false,
    })),
    audience: audience.data
      ? {
          topCountries: audience.data.top_countries ?? [],
          ageGroups: audience.data.age_groups ?? [],
          genderSplit: audience.data.gender_split ?? [],
          source: audience.data.source,
          asOf: audience.data.as_of_date ?? "",
        }
      : null,
    photos,
    videos,
    brands: (brands.data ?? []).map((b) => b.brand_name as string),
    testimonials: (testimonials.data ?? []).map((t) => ({
      id: t.id,
      quote: t.quote,
      authorName: t.author_name ?? undefined,
      authorRole: t.author_role ?? undefined,
      brandName: t.brand_name ?? undefined,
    })),
    services: (services.data ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description ?? undefined,
      deliverables: s.deliverables ?? undefined,
      startingPrice: s.starting_price != null ? Number(s.starting_price) : null,
      currency: s.currency ?? "USD",
      rateVisibility: s.rate_visibility,
      turnaround: s.turnaround ?? undefined,
      usageRights: s.usage_rights ?? undefined,
      featured: Boolean(s.is_featured),
      visible: s.is_visible !== false,
    })),
    publishedAt: p.published_at,
    updatedAt: p.updated_at,
  });
}

export async function dbGetOwner(userId: string): Promise<CreatorProfile | null> {
  const sb = await createServerSupabase();
  if (!sb) return null;
  const { data } = await sb
    .schema("creator_profile")
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data?.id) return null;
  return assembleOwner(data.id as string, userId);
}

export async function dbEnsureOwner(
  userId: string,
  hint?: { name?: string | null; email?: string | null },
): Promise<CreatorProfile | null> {
  const existing = await dbGetOwner(userId);
  if (existing) return existing;
  const sb = await createServerSupabase();
  if (!sb) return null;
  const base = slugify(hint?.name || hint?.email?.split("@")[0] || "creator") || "creator";
  let slug = isValidSlug(base) ? base : `creator-${userId.slice(0, 6)}`;
  const { data: taken } = await sb.schema("creator_profile").from("profiles").select("id").eq("slug", slug).maybeSingle();
  if (taken) slug = `${slug.slice(0, 32)}-${userId.slice(0, 6)}`;
  const { data, error } = await sb
    .schema("creator_profile")
    .from("profiles")
    .insert({
      user_id: userId,
      slug,
      display_name: hint?.name || "",
      contact_email: hint?.email || null,
    })
    .select("id")
    .single();
  if (error || !data) return null;
  return assembleOwner(data.id as string, userId);
}

export async function dbSaveOwner(userId: string, profile: CreatorProfile): Promise<CreatorProfile | null> {
  const sb = await createServerSupabase();
  if (!sb) return null;
  const current = await dbEnsureOwner(userId);
  if (!current) return null;
  const schema = sb.schema("creator_profile");
  const { error } = await schema
    .from("profiles")
    .update({
      slug: profile.slug,
      status: profile.status,
      display_name: profile.displayName,
      handle: profile.handle ?? null,
      headline: profile.headline ?? null,
      photo_url: profile.photoUrl ?? null,
      location: profile.location ?? null,
      niches: profile.niches,
      bio: profile.bio ?? null,
      intro: profile.intro ?? null,
      availability: profile.availability || null,
      turnaround: profile.turnaround ?? null,
      usage_rights: profile.usageRights ?? null,
      contact_email: profile.contactEmail ?? null,
      show_contact_email: Boolean(profile.showContactEmail),
      about: profile.about ?? null,
      ugc_capabilities: profile.ugcCapabilities,
      layout_preset: profile.layoutPreset,
      section_visibility: profile.sectionVisibility,
      section_order: profile.sectionOrder,
      published_at: profile.status === "published" ? profile.publishedAt || new Date().toISOString() : profile.publishedAt,
    })
    .eq("id", current.id)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);

  const pid = current.id;
  await schema.from("social_accounts").delete().eq("profile_id", pid);
  if (profile.socials.length) {
    await schema.from("social_accounts").insert(
      profile.socials.map((s, i) => ({
        profile_id: pid,
        platform: s.platform,
        profile_url: s.url,
        handle: s.handle ?? null,
        sort_order: i,
      })),
    );
  }

  await schema.from("social_metrics").delete().eq("profile_id", pid);
  const metrics = profile.metrics.filter((m) => m.value && m.asOf);
  if (metrics.length) {
    await schema.from("social_metrics").insert(
      metrics.map((m, i) => ({
        profile_id: pid,
        platform: m.platform || null,
        metric_key: m.key || "custom",
        metric_label: m.label,
        value_text: m.value,
        source: m.source === "verified_connected_account" ? "self_reported" : m.source,
        as_of_date: m.asOf,
        is_visible: m.visible !== false,
        sort_order: i,
      })),
    );
  }

  await schema.from("audience_insights").delete().eq("profile_id", pid);
  if (profile.audience && (profile.audience.topCountries?.length || profile.audience.ageGroups?.length || profile.audience.genderSplit?.length)) {
    await schema.from("audience_insights").insert({
      profile_id: pid,
      top_countries: profile.audience.topCountries ?? [],
      age_groups: profile.audience.ageGroups ?? [],
      gender_split: profile.audience.genderSplit ?? [],
      source: profile.audience.source === "verified_connected_account" ? "self_reported" : profile.audience.source,
      as_of_date: profile.audience.asOf || null,
    });
  }

  await schema.from("portfolio_items").delete().eq("profile_id", pid);
  const items = [...profile.photos, ...profile.videos];
  if (items.length) {
    await schema.from("portfolio_items").insert(
      items.map((item, i) => ({
        profile_id: pid,
        media_type: item.mediaType,
        media_url: item.mediaUrl,
        poster_url: item.posterUrl ?? null,
        title: item.title ?? null,
        caption: item.caption ?? null,
        category: item.category ?? null,
        tags: item.tags ?? [],
        brand_name: item.brandName ?? null,
        work_kind: item.workKind ?? null,
        duration_seconds: item.durationSeconds ?? null,
        is_visible: item.visible !== false,
        sort_order: i,
      })),
    );
  }

  await schema.from("services").delete().eq("profile_id", pid);
  if (profile.services.length) {
    await schema.from("services").insert(
      profile.services.map((s, i) => ({
        profile_id: pid,
        name: s.name,
        description: s.description ?? null,
        deliverables: s.deliverables ?? null,
        starting_price: s.startingPrice ?? null,
        currency: s.currency ?? "USD",
        rate_visibility: s.rateVisibility,
        turnaround: s.turnaround ?? null,
        usage_rights: s.usageRights ?? null,
        is_featured: Boolean(s.featured),
        is_visible: s.visible !== false,
        sort_order: i,
      })),
    );
  }

  await schema.from("past_brands").delete().eq("profile_id", pid);
  if (profile.brands.length) {
    await schema.from("past_brands").insert(
      profile.brands.map((name, i) => ({ profile_id: pid, brand_name: name, sort_order: i })),
    );
  }

  await schema.from("testimonials").delete().eq("profile_id", pid);
  if (profile.testimonials.length) {
    await schema.from("testimonials").insert(
      profile.testimonials.map((t, i) => ({
        profile_id: pid,
        quote: t.quote,
        author_name: t.authorName ?? null,
        author_role: t.authorRole ?? null,
        brand_name: t.brandName ?? null,
        sort_order: i,
      })),
    );
  }

  return dbGetOwner(userId);
}

export async function dbInsertEnquiry(
  slug: string,
  enquiry: Omit<Enquiry, "id" | "status" | "createdAt">,
): Promise<boolean> {
  const db = createServiceClient();
  if (!db) return false;
  const { data: profile } = await db
    .schema("creator_profile")
    .from("profiles")
    .select("id, status")
    .eq("slug", slug)
    .maybeSingle();
  if (!profile || profile.status !== "published") return false;
  const { error } = await db.schema("creator_profile").from("enquiries").insert({
    profile_id: profile.id,
    brand_name: enquiry.brandName,
    contact_name: enquiry.contactName ?? null,
    work_email: enquiry.workEmail,
    campaign_type: enquiry.campaignType ?? null,
    budget_range: enquiry.budgetRange ?? null,
    message: enquiry.message,
    source: enquiry.source ?? null,
  });
  return !error;
}

export async function dbListEnquiries(userId: string): Promise<Enquiry[]> {
  const owner = await dbGetOwner(userId);
  if (!owner) return [];
  const sb = await createServerSupabase();
  if (!sb) return [];
  const { data } = await sb
    .schema("creator_profile")
    .from("enquiries")
    .select("*")
    .eq("profile_id", owner.id)
    .order("created_at", { ascending: false });
  return (data ?? []).map((e) => ({
    id: e.id,
    brandName: e.brand_name,
    contactName: e.contact_name ?? undefined,
    workEmail: e.work_email,
    campaignType: e.campaign_type ?? undefined,
    budgetRange: e.budget_range ?? undefined,
    message: e.message,
    source: e.source ?? undefined,
    status: e.status,
    createdAt: e.created_at,
  }));
}

export async function dbRecordView(slug: string, source?: string): Promise<void> {
  const db = createServiceClient();
  if (!db) return;
  const { data } = await db.schema("creator_profile").from("profiles").select("id, status").eq("slug", slug).maybeSingle();
  if (!data || data.status !== "published") return;
  await db.schema("creator_profile").from("page_views").insert({
    profile_id: data.id,
    source: source ?? null,
  });
}

export async function dbViewCount(userId: string): Promise<number> {
  const owner = await dbGetOwner(userId);
  if (!owner) return 0;
  const sb = await createServerSupabase();
  if (!sb) return 0;
  const { count } = await sb
    .schema("creator_profile")
    .from("page_views")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", owner.id);
  return count ?? 0;
}

export async function dbLogAi(userId: string, feature: string, provider: string, model: string, status: string) {
  const owner = await dbGetOwner(userId);
  const db = createServiceClient();
  if (!owner || !db) return;
  await db.schema("creator_profile").from("ai_generations").insert({
    profile_id: owner.id,
    feature,
    provider,
    model,
    status,
  });
}
