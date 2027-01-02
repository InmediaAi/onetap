import type {
  Availability,
  CreatorProfile,
  LayoutPreset,
  Metric,
  MetricSource,
  SectionKey,
  ServiceItem,
} from "./types";
import { DEFAULT_ORDER, DEFAULT_VISIBILITY, SECTION_KEYS } from "./types";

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

export function sectionHasContent(profile: CreatorProfile, key: SectionKey): boolean {
  if (profile.sectionVisibility[key] === false) return false;
  switch (key) {
    case "brands":
      return profile.brands.length > 0;
    case "photos":
      return profile.photos.some((p) => p.visible !== false);
    case "videos":
      return profile.videos.some((p) => p.visible !== false);
    case "capabilities":
      return profile.ugcCapabilities.length > 0;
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
    case "testimonials":
      return profile.testimonials.length > 0;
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

export function orderedSections(profile: CreatorProfile): SectionKey[] {
  const order = (profile.sectionOrder?.length ? profile.sectionOrder : DEFAULT_ORDER).filter(
    (k): k is SectionKey => (SECTION_KEYS as readonly string[]).includes(k),
  );
  const preset: LayoutPreset = profile.layoutPreset;
  let keys = [...order];
  if (preset === "sponsored_posts") {
    keys = keys.filter((k) => k !== "audience");
    const after = keys.indexOf("brands");
    keys.splice(after >= 0 ? after + 1 : 0, 0, "audience");
  }
  return keys.filter((k) => sectionHasContent(profile, k));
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
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001").replace(/\/$/, "");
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
