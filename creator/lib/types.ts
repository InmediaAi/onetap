export type MetricSource = "self_reported" | "public_info" | "verified_connected_account";
export type RateVisibility = "show_price" | "on_request" | "hidden";
export type ProfileStatus = "draft" | "published" | "unpublished";
export type LayoutPreset = "portfolio_first" | "sponsored_posts";
export type Availability = "available" | "limited" | "unavailable";
export type SocialPlatform = "instagram" | "tiktok" | "youtube" | "x" | "threads" | "other";
export type MediaType = "image" | "video";
export type WorkKind = "paid" | "gifted" | "sample";
export type EnquiryStatus = "new" | "read" | "replied" | "archived" | "spam";

export const SECTION_KEYS = [
  "brands",
  "photos",
  "videos",
  "capabilities",
  "audience",
  "testimonials",
  "services",
  "about",
  "enquire",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  handle?: string;
}

export interface Metric {
  id?: string;
  platform: SocialPlatform | "";
  key: string;
  label: string;
  value: string;
  source: MetricSource;
  sourceNote?: string;
  asOf: string;
  visible?: boolean;
}

export interface AudienceInsight {
  topCountries?: { name: string; percent?: number }[];
  ageGroups?: { range: string; percent?: number }[];
  genderSplit?: { label: string; percent?: number }[];
  source: MetricSource;
  asOf: string;
}

export interface PortfolioItem {
  id: string;
  mediaType: MediaType;
  mediaUrl: string;
  posterUrl?: string;
  title?: string;
  caption?: string;
  category?: string;
  tags: string[];
  brandName?: string;
  workKind?: WorkKind;
  durationSeconds?: number;
  visible?: boolean;
}

export interface ServiceItem {
  id: string;
  name: string;
  description?: string;
  deliverables?: string;
  startingPrice?: number | null;
  currency?: string;
  rateVisibility: RateVisibility;
  turnaround?: string;
  usageRights?: string;
  featured?: boolean;
  visible?: boolean;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName?: string;
  authorRole?: string;
  brandName?: string;
}

export interface Suggestion {
  id: string;
  caption: string;
  mediaType: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  permalink?: string;
  source: string;
  date: string;
}

export interface CreatorProfile {
  id: string;
  userId?: string;
  slug: string;
  status: ProfileStatus;
  isDemo?: boolean;
  displayName: string;
  handle?: string;
  headline?: string;
  photoUrl?: string;
  location?: string;
  niches: string[];
  bio?: string;
  intro?: string;
  availability?: Availability | "";
  turnaround?: string;
  usageRights?: string;
  contactEmail?: string;
  showContactEmail?: boolean;
  about?: string;
  ugcCapabilities: string[];
  layoutPreset: LayoutPreset;
  sectionVisibility: Record<SectionKey, boolean>;
  sectionOrder: SectionKey[];
  socials: SocialLink[];
  metrics: Metric[];
  audience?: AudienceInsight | null;
  photos: PortfolioItem[];
  videos: PortfolioItem[];
  brands: string[];
  testimonials: Testimonial[];
  services: ServiceItem[];
  suggestions?: Suggestion[];
  publishedAt?: string | null;
  updatedAt?: string | null;
}

export interface Enquiry {
  id: string;
  brandName: string;
  contactName?: string;
  workEmail: string;
  campaignType?: string;
  budgetRange?: string;
  message: string;
  source?: string;
  status: EnquiryStatus;
  createdAt: string;
}

export const DEFAULT_VISIBILITY: Record<SectionKey, boolean> = {
  brands: true,
  photos: true,
  videos: true,
  capabilities: true,
  audience: true,
  testimonials: true,
  services: true,
  about: true,
  enquire: true,
};

export const DEFAULT_ORDER: SectionKey[] = [...SECTION_KEYS];

export function emptyProfile(partial?: Partial<CreatorProfile>): CreatorProfile {
  return {
    id: partial?.id ?? "local",
    slug: partial?.slug ?? "",
    status: "draft",
    displayName: "",
    niches: [],
    ugcCapabilities: [],
    layoutPreset: "portfolio_first",
    sectionVisibility: { ...DEFAULT_VISIBILITY },
    sectionOrder: [...DEFAULT_ORDER],
    socials: [],
    metrics: [],
    photos: [],
    videos: [],
    brands: [],
    testimonials: [],
    services: [],
    suggestions: [],
    showContactEmail: false,
    ...partial,
  };
}
