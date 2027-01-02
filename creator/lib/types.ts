export type MetricSource = "self_reported" | "public_info" | "verified_connected_account";
export type RateVisibility = "show_price" | "on_request" | "hidden";
export type ProfileStatus = "draft" | "published" | "unpublished";
export type LayoutPreset = "portfolio_first" | "sponsored_posts";
export type Availability = "available" | "limited" | "unavailable";
export type SocialPlatform = "instagram" | "tiktok" | "youtube" | "x" | "threads" | "other";
export type LinkPlatform =
  | SocialPlatform
  | "pinterest"
  | "linkedin"
  | "snapchat"
  | "substack"
  | "shopmy"
  | "ltk"
  | "amazon"
  | "website"
  | "custom";
export const MAX_PROFILE_LINKS = 10;
export type MediaType = "image" | "video";
export type WorkKind = "paid" | "gifted" | "sample";
export type EnquiryStatus = "new" | "read" | "replied" | "archived" | "spam";
export type ServiceGroup = "ugc" | "sponsored" | "addon";

export const SECTION_KEYS = [
  "brands",
  "videos",
  "photos",
  "gallery",
  "capabilities",
  "audience",
  "caseStudies",
  "testimonials",
  "services",
  "about",
  "enquire",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export interface SocialLink {
  id?: string;
  platform: LinkPlatform;
  url: string;
  handle?: string;
  label?: string;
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
  sourceNote?: string;
  permalink?: string;
  instagramMediaId?: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  description?: string;
  format?: string;
  deliverables?: string;
  startingPrice?: number | null;
  currency?: string;
  rateVisibility: RateVisibility;
  turnaround?: string;
  usageRights?: string;
  featured?: boolean;
  visible?: boolean;
  group?: ServiceGroup;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName?: string;
  authorRole?: string;
  brandName?: string;
  visible?: boolean;
}

export interface CaseStudy {
  id: string;
  brandName: string;
  title?: string;
  summary?: string;
  result?: string;
  tags: string[];
  imageUrl?: string;
  visible?: boolean;
}

export interface CapabilityBlock {
  intro?: string;
  categories?: string;
  lengths?: string;
  scripting?: string;
  formats?: string;
  delivery?: string;
  rawFootage?: string;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterConfig {
  privacyHref?: string;
  termsHref?: string;
  reportHref?: string;
  extraLinks?: FooterLink[];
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
  likeCount?: number;
  commentsCount?: number;
  timestamp?: string;
  followers?: number;
  viewCount?: number;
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
  languages: string[];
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
  capabilities: CapabilityBlock;
  ctaPrimary?: string;
  ctaSecondary?: string;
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
  caseStudies: CaseStudy[];
  services: ServiceItem[];
  suggestions?: Suggestion[];
  footer: FooterConfig;
  showcaseDone?: boolean;
  ratesHidden?: boolean;
  hasUnpublishedChanges?: boolean;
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
  gallery: true,
  capabilities: true,
  audience: true,
  caseStudies: true,
  testimonials: true,
  services: true,
  about: true,
  enquire: true,
};

export const DEFAULT_ORDER: SectionKey[] = [...SECTION_KEYS];

export const DEFAULT_FOOTER: FooterConfig = {
  privacyHref: "/privacy",
  termsHref: "/terms",
  reportHref: "mailto:privacy@onetapatelier.com?subject=Report%20a%20creator%20profile",
  extraLinks: [],
};

export const DEFAULT_CAPABILITIES: CapabilityBlock = {};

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
    metrics: [],
    photos: [],
    videos: [],
    brands: [],
    testimonials: [],
    services: [],
    suggestions: [],
    showContactEmail: false,
    showcaseDone: false,
    ...partial,
    languages: partial?.languages ?? [],
    capabilities: { ...DEFAULT_CAPABILITIES, ...(partial?.capabilities || {}) },
    footer: { ...DEFAULT_FOOTER, ...(partial?.footer || {}), extraLinks: partial?.footer?.extraLinks ?? [] },
    caseStudies: partial?.caseStudies ?? [],
    socials: partial?.socials ?? [],
  };
}
