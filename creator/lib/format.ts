import type {
  Availability,
  CapabilityBlock,
  CreatorProfile,
  FooterConfig,
  LayoutPreset,
  Metric,
  MetricSource,
  PortfolioItem,
  SectionKey,
  ServiceItem,
} from "./types";
import { DEFAULT_FOOTER, DEFAULT_ORDER, DEFAULT_VISIBILITY, SECTION_KEYS } from "./types";
import { fallbackOrigin } from "./origin";

export function formatDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso.includes("T") ? iso : `${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function sourceKind(source: MetricSource): string {
  if (source === "verified_connected_account") return "Verified API";
  if (source === "public_info") return "Public";
  return "Self-reported";
}

export function sourceLabel(source: MetricSource, asOf?: string | null, note?: string): string {
  if (note) return note;
  const date = formatDate(asOf);
  if (source === "verified_connected_account") {
    return date ? `Verified via connected account, updated ${date}` : "Verified via connected account";
  }
  if (source === "public_info") {
    return date ? `Publicly available information, as of ${date}` : "Publicly available information";
  }
  return date ? `Self-reported by creator, as of ${date}` : "Self-reported by creator";
}

export function compactSource(metric: Metric): string {
  const date = formatDate(metric.asOf);
  const kind = sourceKind(metric.source);
  return date ? `${kind} · ${date}` : kind;
}

export function availabilityLabel(value?: Availability | "" | null): string | null {
  if (value === "available") return "Open for bookings";
  if (value === "limited") return "Limited availability";
  if (value === "unavailable") return "Not taking bookings";
  return null;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function formatPrice(amount?: number | null, currency = "USD"): string | null {
  if (amount == null || Number.isNaN(amount)) return null;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function featuredService(profile: CreatorProfile): ServiceItem | undefined {
  const visible = profile.services.filter((s) => s.visible !== false && s.rateVisibility !== "hidden");
  return visible.find((s) => s.featured) ?? visible[0];
}

export function heroTerms(profile: CreatorProfile): string[] {
  const parts: string[] = [];
  const svc = featuredService(profile);
  if (svc) {
    if (svc.rateVisibility === "show_price") {
      const price = formatPrice(svc.startingPrice, svc.currency);
      if (price) parts.push(`${svc.name} from ${price}`);
    } else if (svc.rateVisibility === "on_request") {
      parts.push(`${svc.name} · Rates on request`);
    }
    if (svc.turnaround) parts.push(svc.turnaround);
  }
  if (profile.turnaround && !parts.includes(profile.turnaround)) {
    parts.push(profile.turnaround);
  }
  const avail = availabilityLabel(profile.availability);
  if (avail) parts.push(avail);
  return parts;
}

export function visibleMetrics(profile: CreatorProfile): Metric[] {
  return profile.metrics.filter((m) => m.visible !== false && m.value && m.asOf);
}

export function heroStats(profile: CreatorProfile): Metric[] {
  const metrics = visibleMetrics(profile);
  const preferred = metrics.filter((m) => /follower|subscriber/i.test(`${m.key} ${m.label}`));
  return (preferred.length ? preferred : metrics).slice(0, 4);
}

export function workKindLabel(kind?: string): string {
  if (kind === "paid") return "Paid collaboration";
  if (kind === "gifted") return "Gifted collaboration";
  if (kind === "sample") return "Sample work";
  return "";
}

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds < 0) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function lookbookPhotos(profile: CreatorProfile): PortfolioItem[] {
  return profile.photos.filter(
    (item) => item.visible !== false && item.workKind !== "gifted",
  );
}

export function galleryItems(profile: CreatorProfile): PortfolioItem[] {
  return [...profile.photos, ...profile.videos].filter(
    (item) => item.visible !== false && (item.workKind === "gifted" || item.workKind === "sample"),
  );
}

export function visibleReels(profile: CreatorProfile): PortfolioItem[] {
  return profile.videos.filter((item) => item.visible !== false);
}

export function capabilityLines(profile: CreatorProfile): { label: string; value: string }[] {
  const block: CapabilityBlock = profile.capabilities || {};
  const rows = [
    { label: "Categories", value: block.categories || profile.ugcCapabilities.join(", ") },
    { label: "Lengths", value: block.lengths || "" },
    { label: "Scripting & hooks", value: block.scripting || "" },
    { label: "Formats", value: block.formats || "" },
    { label: "Delivery", value: block.delivery || "" },
    { label: "Raw footage", value: block.rawFootage || "" },
  ];
  return rows.filter((row) => row.value.trim());
}

export function sectionHasContent(profile: CreatorProfile, key: SectionKey): boolean {
  if (profile.sectionVisibility[key] === false) return false;
  switch (key) {
    case "brands":
      return profile.brands.length > 0;
    case "photos":
      return lookbookPhotos(profile).length > 0;
    case "videos":
      return visibleReels(profile).length > 0;
    case "gallery":
      return galleryItems(profile).length > 0;
    case "capabilities":
      return capabilityLines(profile).length > 0 || Boolean(profile.capabilities?.intro);
    case "audience":
      return (
        visibleMetrics(profile).length > 0 ||
        Boolean(
          profile.audience &&
            ((profile.audience.topCountries?.length ?? 0) > 0 ||
              (profile.audience.ageGroups?.length ?? 0) > 0 ||
              (profile.audience.genderSplit?.length ?? 0) > 0),
        )
      );
    case "caseStudies":
      return (profile.caseStudies || []).some((item) => item.visible !== false);
    case "testimonials":
      return profile.testimonials.some((item) => item.visible !== false);
    case "services":
      return profile.services.some((s) => s.visible !== false && s.rateVisibility !== "hidden");
    case "about":
      return Boolean(profile.about || profile.bio);
    case "enquire":
      return true;
    default:
      return false;
  }
}

export function normalizeOrder(raw: unknown): SectionKey[] {
  const incoming = Array.isArray(raw) ? raw.filter((k): k is SectionKey => (SECTION_KEYS as readonly string[]).includes(String(k))) : [];
  const order = incoming.length ? [...incoming] : [...DEFAULT_ORDER];
  for (const key of SECTION_KEYS) {
    if (!order.includes(key)) order.push(key);
  }
  return order;
}

export function orderedSections(profile: CreatorProfile, includeEmpty = false): SectionKey[] {
  const order = normalizeOrder(profile.sectionOrder);
  const preset: LayoutPreset = profile.layoutPreset;
  let keys = [...order];
  if (preset === "sponsored_posts") {
    keys = keys.filter((k) => k !== "audience");
    const after = keys.indexOf("brands");
    keys.splice(after >= 0 ? after + 1 : 0, 0, "audience");
  }
  return keys.filter((k) => includeEmpty || sectionHasContent(profile, k) || profile.sectionVisibility[k] !== false && includeEmpty);
}

export function publicSections(profile: CreatorProfile): SectionKey[] {
  return orderedSections(profile).filter((k) => sectionHasContent(profile, k));
}

export function normalizeVisibility(raw: unknown): Record<SectionKey, boolean> {
  const next = { ...DEFAULT_VISIBILITY };
  if (raw && typeof raw === "object") {
    for (const key of SECTION_KEYS) {
      const v = (raw as Record<string, unknown>)[key];
      if (typeof v === "boolean") next[key] = v;
    }
  }
  return next;
}

export function normalizeFooter(raw: unknown): FooterConfig {
  const next: FooterConfig = { ...DEFAULT_FOOTER, extraLinks: [] };
  if (!raw || typeof raw !== "object") return next;
  const row = raw as Record<string, unknown>;
  if (typeof row.privacyHref === "string") next.privacyHref = row.privacyHref;
  if (typeof row.termsHref === "string") next.termsHref = row.termsHref;
  if (typeof row.reportHref === "string") next.reportHref = row.reportHref;
  if (Array.isArray(row.extraLinks)) {
    next.extraLinks = row.extraLinks
      .filter((item): item is { label: string; href: string } => Boolean(item && typeof item === "object"))
      .map((item) => ({ label: String(item.label || ""), href: String(item.href || "") }))
      .filter((item) => item.label && item.href);
  }
  return next;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "dashboard",
  "edit",
  "editor",
  "login",
  "signup",
  "onboarding",
  "preview",
  "onetap",
  "atelier",
  "support",
  "help",
  "about",
  "pricing",
  "new",
  "me",
  "profile",
  "auth",
  "create",
  "media-kit",
  "fonts",
  "demo",
  "favicon",
  "robots",
  "sitemap",
  "privacy",
  "terms",
]);

export function isValidSlug(slug: string): boolean {
  return (
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
    slug.length >= 3 &&
    slug.length <= 40 &&
    !RESERVED_SLUGS.has(slug)
  );
}

export function demoFixturesEnabled(): boolean {
  const flag = (process.env.CREATOR_DEMO || "").trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off") return false;
  if (flag === "1" || flag === "true" || flag === "yes" || flag === "on") return true;
  if (process.env.VERCEL_ENV === "production") return false;
  return true;
}

export function siteUrl(): string {
  return fallbackOrigin();
}

export function shareUrl(slug: string, src = "share"): string {
  return `${siteUrl()}/${slug}?src=${encodeURIComponent(src)}`;
}

export function labelCampaign(value?: string): string {
  const map: Record<string, string> = {
    ugc: "UGC",
    sponsored: "Sponsored post",
    ambassador: "Ambassador",
    event: "Event",
    other: "Other",
  };
  return (value && map[value]) || value || "Brief";
}

export function labelBudget(value?: string): string {
  const map: Record<string, string> = {
    under_500: "Under $500",
    "500_999": "$500–$999",
    "1000_2499": "$1,000–$2,499",
    "2500_plus": "$2,500+",
    not_sure: "Not sure yet",
  };
  return (value && map[value]) || value || "";
}

export function engagementScore(
  likes?: number | null,
  comments?: number | null,
  followers?: number | null,
): number {
  const total = (Number(likes) || 0) + (Number(comments) || 0);
  if (followers && followers > 0) return total / followers;
  return total;
}

export function isReelType(mediaType?: string, permalink?: string, productType?: string): boolean {
  const value = String(mediaType || "").toUpperCase();
  const product = String(productType || "").toUpperCase();
  if (value === "IMAGE" || value === "CAROUSEL" || value === "CAROUSEL_ALBUM") return false;
  return product === "REELS" || value === "VIDEO" || value === "REELS" || value === "VIDEO/REELS";
}

export function isPlayableVideo(url?: string | null): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(String(url || ""));
}

export function isPhotoType(mediaType?: string, permalink?: string, productType?: string): boolean {
  if (isReelType(mediaType, permalink, productType)) return false;
  const value = String(mediaType || "").toUpperCase();
  return value === "IMAGE" || value === "CAROUSEL" || value === "CAROUSEL_ALBUM" || value === "image" || !value;
}
