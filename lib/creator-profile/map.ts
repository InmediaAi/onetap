import type {
  AudienceInsight,
  CreatorProfile,
  Metric,
  PortfolioItem,
  ServiceItem,
  SocialLink,
  Testimonial,
} from "./types";
import { DEFAULT_ORDER, emptyProfile } from "./types";
import { normalizeVisibility } from "./format";

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function mediaPublicUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (pathOrUrl.startsWith("http") || pathOrUrl.startsWith("/")) return pathOrUrl;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return pathOrUrl;
  return `${base}/storage/v1/object/public/${pathOrUrl}`;
}

export function mapPublicRow(row: Record<string, unknown>): CreatorProfile {
  const portfolio = asArray<Record<string, unknown>>(row.portfolio);
  const photos: PortfolioItem[] = [];
  const videos: PortfolioItem[] = [];
  for (const item of portfolio) {
    const mapped: PortfolioItem = {
      id: String(item.id ?? ""),
      mediaType: item.media_type === "video" ? "video" : "image",
      mediaUrl: mediaPublicUrl(String(item.media_url ?? "")) ?? "",
      posterUrl: mediaPublicUrl(item.poster_url ? String(item.poster_url) : undefined),
      title: item.title ? String(item.title) : undefined,
      caption: item.caption ? String(item.caption) : undefined,
      category: item.category ? String(item.category) : undefined,
      tags: asArray<string>(item.tags),
      brandName: item.brand_name ? String(item.brand_name) : undefined,
      workKind: item.work_kind as PortfolioItem["workKind"],
      durationSeconds: typeof item.duration_seconds === "number" ? item.duration_seconds : undefined,
    };
    if (mapped.mediaType === "video") videos.push(mapped);
    else photos.push(mapped);
  }

  const audienceRaw = row.audience as Record<string, unknown> | null;
  const audience: AudienceInsight | null = audienceRaw
    ? {
        topCountries: asArray(audienceRaw.top_countries),
        ageGroups: asArray(audienceRaw.age_groups),
        genderSplit: asArray(audienceRaw.gender_split),
        source: (audienceRaw.source as AudienceInsight["source"]) ?? "self_reported",
        asOf: String(audienceRaw.as_of_date ?? ""),
      }
    : null;

  return emptyProfile({
    id: String(row.slug ?? ""),
    slug: String(row.slug ?? ""),
    status: "published",
    isDemo: Boolean(row.is_demo),
    displayName: String(row.display_name ?? ""),
    handle: row.handle ? String(row.handle) : undefined,
    headline: row.headline ? String(row.headline) : undefined,
    photoUrl: mediaPublicUrl((row.photo_url as string) || (row.photo_path as string)),
    location: row.location ? String(row.location) : undefined,
    niches: asArray<string>(row.niches),
    bio: row.bio ? String(row.bio) : undefined,
    intro: row.intro ? String(row.intro) : undefined,
    availability: (row.availability as CreatorProfile["availability"]) ?? "",
    turnaround: row.turnaround ? String(row.turnaround) : undefined,
    usageRights: row.usage_rights ? String(row.usage_rights) : undefined,
    contactEmail: row.contact_email ? String(row.contact_email) : undefined,
    showContactEmail: Boolean(row.contact_email),
    about: row.about ? String(row.about) : undefined,
    ugcCapabilities: asArray<string>(row.ugc_capabilities),
    layoutPreset: row.layout_preset === "sponsored_posts" ? "sponsored_posts" : "portfolio_first",
    sectionVisibility: normalizeVisibility(row.section_visibility),
    sectionOrder: asArray<string>(row.section_order).length
      ? (asArray<string>(row.section_order) as CreatorProfile["sectionOrder"])
      : [...DEFAULT_ORDER],
    socials: asArray<Record<string, unknown>>(row.socials).map((s) => ({
      platform: (s.platform as SocialLink["platform"]) ?? "other",
      url: String(s.profile_url ?? s.url ?? ""),
      handle: s.handle ? String(s.handle) : undefined,
    })),
    metrics: asArray<Record<string, unknown>>(row.metrics).map((m) => ({
      platform: (m.platform as Metric["platform"]) ?? "",
      key: String(m.metric_key ?? ""),
      label: String(m.metric_label ?? m.metric_key ?? ""),
      value: m.value_text
        ? String(m.value_text)
        : m.value_numeric != null
          ? String(m.value_numeric)
          : "",
      source: (m.source as Metric["source"]) ?? "self_reported",
      asOf: String(m.as_of_date ?? ""),
    })),
    audience,
    photos,
    videos,
    brands: asArray<Record<string, unknown>>(row.brands).map((b) => String(b.brand_name ?? "")).filter(Boolean),
    testimonials: asArray<Record<string, unknown>>(row.testimonials).map((t) => ({
      id: String(t.id ?? ""),
      quote: String(t.quote ?? ""),
      authorName: t.author_name ? String(t.author_name) : undefined,
      authorRole: t.author_role ? String(t.author_role) : undefined,
      brandName: t.brand_name ? String(t.brand_name) : undefined,
    })) as Testimonial[],
    services: asArray<Record<string, unknown>>(row.services).map((s) => ({
      id: String(s.id ?? ""),
      name: String(s.name ?? ""),
      description: s.description ? String(s.description) : undefined,
      deliverables: s.deliverables ? String(s.deliverables) : undefined,
      startingPrice: s.starting_price != null ? Number(s.starting_price) : null,
      currency: s.currency ? String(s.currency) : "USD",
      rateVisibility: (s.rate_visibility as ServiceItem["rateVisibility"]) ?? "on_request",
      turnaround: s.turnaround ? String(s.turnaround) : undefined,
      usageRights: s.usage_rights ? String(s.usage_rights) : undefined,
      featured: Boolean(s.is_featured),
    })),
    publishedAt: row.published_at ? String(row.published_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  });
}
