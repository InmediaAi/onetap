import { normalizeFooter, normalizeOrder, normalizeVisibility } from "./format";
import {
  DEFAULT_CAPABILITIES,
  emptyProfile,
  type CapabilityBlock,
  type CaseStudy,
  type CreatorProfile,
  type Enquiry,
  type Metric,
  type PortfolioItem,
  type ServiceGroup,
  type ServiceItem,
  type SocialLink,
  type Suggestion,
} from "./types";

type Row = Record<string, unknown>;

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function capabilitiesFrom(value: unknown, fallback: string[]): CapabilityBlock {
  const block: CapabilityBlock = { ...DEFAULT_CAPABILITIES };
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    if (typeof row.intro === "string") block.intro = row.intro;
    if (typeof row.categories === "string") block.categories = row.categories;
    if (typeof row.lengths === "string") block.lengths = row.lengths;
    if (typeof row.scripting === "string") block.scripting = row.scripting;
    if (typeof row.formats === "string") block.formats = row.formats;
    if (typeof row.delivery === "string") block.delivery = row.delivery;
    if (typeof row.rawFootage === "string") block.rawFootage = row.rawFootage;
  }
  if (!block.categories && fallback.length) block.categories = fallback.join(", ");
  return block;
}

function groupFrom(value: unknown): ServiceGroup | undefined {
  return value === "ugc" || value === "sponsored" || value === "addon" ? value : undefined;
}

export function portfolioFromRows(portfolio: Row[]): { photos: PortfolioItem[]; videos: PortfolioItem[] } {
  const photos: PortfolioItem[] = [];
  const videos: PortfolioItem[] = [];
  for (const item of portfolio) {
    const mapped: PortfolioItem = {
      id: str(item.id) || crypto.randomUUID(),
      mediaType: item.media_type === "video" || item.mediaType === "video" ? "video" : "image",
      mediaUrl: str(item.media_url) || str(item.mediaUrl),
      posterUrl: str(item.poster_url) || str(item.posterUrl) || undefined,
      title: str(item.title) || undefined,
      caption: str(item.caption) || undefined,
      category: str(item.category) || undefined,
      tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
      brandName: str(item.brand_name) || str(item.brandName) || undefined,
      workKind:
        item.work_kind === "paid" || item.work_kind === "gifted" || item.work_kind === "sample"
          ? item.work_kind
          : item.workKind === "paid" || item.workKind === "gifted" || item.workKind === "sample"
            ? item.workKind
            : undefined,
      durationSeconds:
        typeof item.duration_seconds === "number"
          ? item.duration_seconds
          : typeof item.durationSeconds === "number"
            ? item.durationSeconds
            : undefined,
      visible: item.is_visible !== false && item.visible !== false,
      sourceNote: str(item.source_note) || str(item.sourceNote) || undefined,
      permalink: str(item.permalink) || undefined,
      instagramMediaId: str(item.instagram_media_id) || str(item.instagramMediaId) || undefined,
    };
    if (mapped.mediaType === "video") videos.push(mapped);
    else photos.push(mapped);
  }
  return { photos, videos };
}

export function profileFromPublicRow(row: Row): CreatorProfile {
  const portfolio = Array.isArray(row.portfolio) ? (row.portfolio as Row[]) : [];
  const { photos, videos } = portfolioFromRows(portfolio);
  const metrics: Metric[] = Array.isArray(row.metrics)
    ? (row.metrics as Row[]).map((item) => ({
        platform: (str(item.platform) || "") as Metric["platform"],
        key: str(item.metric_key),
        label: str(item.metric_label) || str(item.metric_key),
        value: str(item.value_text) || String(item.value_numeric ?? ""),
        source: (str(item.source) || "self_reported") as Metric["source"],
        sourceNote: str(item.source_note) || undefined,
        asOf: str(item.as_of_date),
      }))
    : [];
  const services: ServiceItem[] = Array.isArray(row.services)
    ? (row.services as Row[]).map((item) => ({
        id: str(item.id) || crypto.randomUUID(),
        name: str(item.name),
        description: str(item.description) || undefined,
        deliverables: str(item.deliverables) || undefined,
        format: str(item.format) || undefined,
        startingPrice: typeof item.starting_price === "number" ? item.starting_price : item.starting_price ? Number(item.starting_price) : null,
        currency: str(item.currency) || "USD",
        rateVisibility: (str(item.rate_visibility) || "on_request") as ServiceItem["rateVisibility"],
        turnaround: str(item.turnaround) || undefined,
        usageRights: str(item.usage_rights) || undefined,
        featured: Boolean(item.is_featured),
        group: groupFrom(item.service_group),
      }))
    : [];
  const socials: SocialLink[] = Array.isArray(row.socials)
    ? (row.socials as Row[]).map((item) => ({
        id: str(item.id) || undefined,
        platform: (str(item.platform) || "other") as SocialLink["platform"],
        url: str(item.profile_url) || str(item.url),
        handle: str(item.handle) || undefined,
        label: str(item.label) || undefined,
      }))
    : [];
  const ugc = Array.isArray(row.ugc_capabilities) ? (row.ugc_capabilities as string[]) : [];
  const caseStudies: CaseStudy[] = Array.isArray(row.case_studies)
    ? (row.case_studies as Row[]).map((item) => ({
        id: str(item.id) || crypto.randomUUID(),
        brandName: str(item.brand_name),
        title: str(item.title) || undefined,
        summary: str(item.summary) || undefined,
        result: str(item.result) || undefined,
        tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
        imageUrl: str(item.image_url) || undefined,
      }))
    : [];
  return emptyProfile({
    id: str(row.id) || str(row.slug),
    slug: str(row.slug),
    status: "published",
    isDemo: Boolean(row.is_demo),
    displayName: str(row.display_name),
    handle: str(row.handle) || undefined,
    headline: str(row.headline) || undefined,
    photoUrl: str(row.photo_url) || undefined,
    location: str(row.location) || undefined,
    languages: Array.isArray(row.languages) ? (row.languages as string[]) : [],
    niches: Array.isArray(row.niches) ? (row.niches as string[]) : [],
    bio: str(row.bio) || undefined,
    intro: str(row.intro) || undefined,
    availability: (str(row.availability) || "") as CreatorProfile["availability"],
    turnaround: str(row.turnaround) || undefined,
    usageRights: str(row.usage_rights) || undefined,
    contactEmail: str(row.contact_email) || undefined,
    showContactEmail: Boolean(row.contact_email),
    about: str(row.about) || undefined,
    ugcCapabilities: ugc,
    capabilities: capabilitiesFrom(row.capabilities, ugc),
    ctaPrimary: str(row.cta_primary) || undefined,
    ctaSecondary: str(row.cta_secondary) || undefined,
    layoutPreset: row.layout_preset === "sponsored_posts" ? "sponsored_posts" : "portfolio_first",
    sectionVisibility: normalizeVisibility(row.section_visibility),
    ratesHidden: Boolean(
      row.rates_hidden ||
        (row.section_visibility && typeof row.section_visibility === "object" && (row.section_visibility as { ratesHidden?: boolean }).ratesHidden),
    ),
    sectionOrder: normalizeOrder(row.section_order),
    socials,
    metrics,
    audience: row.audience && typeof row.audience === "object" ? (row.audience as CreatorProfile["audience"]) : null,
    photos,
    videos,
    brands: Array.isArray(row.brands) ? (row.brands as Row[]).map((item) => str(item.brand_name)).filter(Boolean) : [],
    testimonials: Array.isArray(row.testimonials)
      ? (row.testimonials as Row[]).map((item) => ({
          id: str(item.id) || crypto.randomUUID(),
          quote: str(item.quote),
          authorName: str(item.author_name) || undefined,
          authorRole: str(item.author_role) || undefined,
          brandName: str(item.brand_name) || undefined,
        }))
      : [],
    caseStudies,
    services,
    footer: normalizeFooter(row.footer_links),
    publishedAt: str(row.published_at) || null,
    updatedAt: str(row.updated_at) || null,
  });
}

export function enquiryFromRow(row: Row): Enquiry {
  return {
    id: str(row.id),
    brandName: str(row.brand_name),
    contactName: str(row.contact_name) || undefined,
    workEmail: str(row.work_email),
    campaignType: str(row.campaign_type) || undefined,
    budgetRange: str(row.budget_range) || undefined,
    message: str(row.message),
    source: str(row.source) || undefined,
    status: (str(row.status) || "new") as Enquiry["status"],
    createdAt: str(row.created_at),
  };
}

export function suggestionsFrom(value: unknown): Suggestion[] {
  if (!Array.isArray(value)) return [];
  return value as Suggestion[];
}

export function profileFromDraft(value: unknown, fallback: CreatorProfile): CreatorProfile {
  if (!value || typeof value !== "object") return fallback;
  return emptyProfile({ ...fallback, ...(value as Partial<CreatorProfile>), id: fallback.id, userId: fallback.userId });
}
