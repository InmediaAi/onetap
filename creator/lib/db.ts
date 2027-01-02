import "server-only";
import { createAnonSchemaClient, createServerSupabase, createServiceClient } from "./supabase/server";
import { enquiryFromRow, profileFromPublicRow, suggestionsFrom } from "./map";
import { emptyProfile, type CreatorProfile, type Enquiry } from "./types";

function schemaClient() {
  return createServiceClient();
}

export async function dbSchemaReady(): Promise<boolean> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return false;
  const { error } = await client.from("public_pages").select("slug").limit(1);
  return !error;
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

export async function dbRedirect(slug: string): Promise<string | null> {
  const client = createAnonSchemaClient() || createServiceClient();
  if (!client) return null;
  const { data } = await client.from("public_slug_redirects").select("current_slug").eq("old_slug", slug).maybeSingle();
  const current = data && typeof data === "object" ? String((data as { current_slug?: string }).current_slug || "") : "";
  return current && current !== slug ? current : null;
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
  const [socials, metrics, portfolio, services, brands, testimonials] = await Promise.all([
    client.schema("creator_profile").from("social_accounts").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("social_metrics").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("portfolio_items").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("services").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("past_brands").select("*").eq("profile_id", profileId).order("sort_order"),
    client.schema("creator_profile").from("testimonials").select("*").eq("profile_id", profileId).order("sort_order"),
  ]);
  const photos = [];
  const videos = [];
  for (const item of (portfolio.data ?? []) as Record<string, unknown>[]) {
    const mapped = {
      id: String(item.id),
      mediaType: item.media_type === "video" ? ("video" as const) : ("image" as const),
      mediaUrl: String(item.media_url || ""),
      posterUrl: item.poster_url ? String(item.poster_url) : undefined,
      title: item.title ? String(item.title) : undefined,
      caption: item.caption ? String(item.caption) : undefined,
      tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
      brandName: item.brand_name ? String(item.brand_name) : undefined,
      visible: item.is_visible !== false,
    };
    if (mapped.mediaType === "video") videos.push(mapped);
    else photos.push(mapped);
  }
  return emptyProfile({
    id: profileId,
    userId,
    slug: String(row.slug || ""),
    status: (String(row.status || "draft") as CreatorProfile["status"]),
    displayName: String(row.display_name || ""),
    handle: row.handle ? String(row.handle) : undefined,
    headline: row.headline ? String(row.headline) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    location: row.location ? String(row.location) : undefined,
    niches: Array.isArray(row.niches) ? (row.niches as string[]) : [],
    bio: row.bio ? String(row.bio) : undefined,
    intro: row.intro ? String(row.intro) : undefined,
    availability: (row.availability as CreatorProfile["availability"]) || "",
    turnaround: row.turnaround ? String(row.turnaround) : undefined,
    usageRights: row.usage_rights ? String(row.usage_rights) : undefined,
    contactEmail: row.contact_email ? String(row.contact_email) : undefined,
    showContactEmail: Boolean(row.show_contact_email),
    about: row.about ? String(row.about) : undefined,
    ugcCapabilities: Array.isArray(row.ugc_capabilities) ? (row.ugc_capabilities as string[]) : [],
    layoutPreset: row.layout_preset === "sponsored_posts" ? "sponsored_posts" : "portfolio_first",
    sectionVisibility: (row.section_visibility as CreatorProfile["sectionVisibility"]) || undefined,
    sectionOrder: Array.isArray(row.section_order) ? (row.section_order as CreatorProfile["sectionOrder"]) : undefined,
    socials: ((socials.data ?? []) as Record<string, unknown>[]).map((item) => ({
      platform: String(item.platform) as CreatorProfile["socials"][number]["platform"],
      url: String(item.profile_url || ""),
      handle: item.handle ? String(item.handle) : undefined,
    })),
    metrics: ((metrics.data ?? []) as Record<string, unknown>[]).map((item) => ({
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
    photos,
    videos,
    brands: ((brands.data ?? []) as Record<string, unknown>[]).map((item) => String(item.brand_name || "")).filter(Boolean),
    testimonials: ((testimonials.data ?? []) as Record<string, unknown>[]).map((item) => ({
      id: String(item.id),
      quote: String(item.quote || ""),
      authorName: item.author_name ? String(item.author_name) : undefined,
      brandName: item.brand_name ? String(item.brand_name) : undefined,
    })),
    services: ((services.data ?? []) as Record<string, unknown>[]).map((item) => ({
      id: String(item.id),
      name: String(item.name || ""),
      description: item.description ? String(item.description) : undefined,
      startingPrice: item.starting_price == null ? null : Number(item.starting_price),
      currency: String(item.currency || "USD"),
      rateVisibility: String(item.rate_visibility || "on_request") as CreatorProfile["services"][number]["rateVisibility"],
      turnaround: item.turnaround ? String(item.turnaround) : undefined,
      featured: Boolean(item.is_featured),
      visible: item.is_visible !== false,
    })),
    suggestions: suggestionsFrom(row.draft_suggestions),
    publishedAt: row.published_at ? String(row.published_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  });
}

export async function dbSaveOwner(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const sb = await createServerSupabase();
  if (!sb) throw new Error("Sign in to save.");
  const client = sb.schema("creator_profile");
  const existing = await dbGetOwner(userId);
  const payload = {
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
    section_visibility: profile.sectionVisibility,
    section_order: profile.sectionOrder,
    draft_suggestions: profile.suggestions ?? [],
    published_at: profile.status === "published" ? profile.publishedAt || new Date().toISOString() : profile.publishedAt,
  };
  let profileId = existing?.id;
  if (existing) {
    const { error } = await client.from("profiles").update(payload).eq("id", existing.id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await client.from("profiles").insert(payload).select("id").single();
    if (error || !data) throw new Error(error?.message || "Could not create the profile.");
    profileId = String((data as { id: string }).id);
  }
  if (!profileId) throw new Error("Could not save the profile.");

  await client.from("social_accounts").delete().eq("profile_id", profileId);
  if (profile.socials.length) {
    await client.from("social_accounts").insert(
      profile.socials.map((item, index) => ({
        profile_id: profileId,
        platform: item.platform,
        profile_url: item.url,
        handle: item.handle || null,
        sort_order: index,
      })),
    );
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
      media.map((item, index) => ({
        profile_id: profileId,
        media_type: item.mediaType,
        media_url: item.mediaUrl,
        poster_url: item.posterUrl || null,
        title: item.title || null,
        caption: item.caption || null,
        tags: item.tags || [],
        brand_name: item.brandName || null,
        is_visible: item.visible !== false,
        sort_order: index,
      })),
    );
  }
  await client.from("services").delete().eq("profile_id", profileId);
  if (profile.services.length) {
    await client.from("services").insert(
      profile.services.map((item, index) => ({
        profile_id: profileId,
        name: item.name,
        description: item.description || null,
        starting_price: item.startingPrice ?? null,
        currency: item.currency || "USD",
        rate_visibility: item.rateVisibility,
        turnaround: item.turnaround || null,
        is_featured: Boolean(item.featured) && index === profile.services.findIndex((svc) => svc.featured),
        is_visible: item.visible !== false,
        sort_order: index,
      })),
    );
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
        brand_name: item.brandName || null,
        sort_order: index,
      })),
    );
  }
  const saved = await dbGetOwner(userId);
  if (!saved) throw new Error("Saved, but the profile could not be reloaded.");
  return saved;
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
