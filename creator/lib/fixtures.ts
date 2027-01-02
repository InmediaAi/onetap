import type { CreatorProfile } from "./types";
import { DEFAULT_ORDER, DEFAULT_VISIBILITY } from "./types";

const storm = "/demo/storm";
const gigi = "/demo/gigi";

export const DEMO_SLUGS = ["storm", "giovana-schmitz"] as const;

export const STORM_PROFILE: CreatorProfile = {
  id: "demo-storm",
  slug: "storm",
  status: "published",
  isDemo: true,
  displayName: "Storm",
  handle: "@_stormiam_ugc",
  headline: "UGC Creator · Fashion, Beauty, Skincare",
  photoUrl: `${storm}/portfolio-01-portrait-orange-hair.jpg`,
  location: "Dallas, Texas",
  niches: ["Fashion", "Beauty", "Skincare"],
  intro:
    "UGC videos and photos for fashion, beauty and skincare brands. Product reviews, unboxings, stills and voice-overs.",
  bio: "UGC videos and photos for fashion, beauty and skincare brands. Product reviews, unboxings, stills and voice-overs.",
  about:
    "I am a digital UGC creator based in Dallas, Texas, specialising in fashion, beauty and skincare. I research each brand and create organic and paid content that matches the brand's style.",
  availability: "",
  turnaround: "",
  usageRights: "",
  contactEmail: "",
  showContactEmail: false,
  ugcCapabilities: ["Product photography", "Unboxing", "Short-form video", "Voice-overs", "Raw footage testimonials"],
  layoutPreset: "portfolio_first",
  sectionVisibility: { ...DEFAULT_VISIBILITY },
  sectionOrder: [...DEFAULT_ORDER],
  socials: [
    { platform: "instagram", url: "https://www.instagram.com/_stormiam_ugc/", handle: "_stormiam_ugc" },
    { platform: "threads", url: "https://www.threads.com/@_stormiam_ugc", handle: "_stormiam_ugc" },
  ],
  metrics: [],
  audience: null,
  photos: [
    { id: "storm-p1", mediaType: "image", mediaUrl: `${storm}/portfolio-01-portrait-orange-hair.jpg`, title: "Portrait", caption: "Public portfolio still", tags: ["portrait"] },
    { id: "storm-p2", mediaType: "image", mediaUrl: `${storm}/portfolio-02-about-selfie.jpg`, title: "About", caption: "Public portfolio still", tags: ["portrait"] },
    { id: "storm-p3", mediaType: "image", mediaUrl: `${storm}/portfolio-03-snack-box.jpg`, title: "Snack box", caption: "Product still", tags: ["food"] },
    { id: "storm-p4", mediaType: "image", mediaUrl: `${storm}/portfolio-04-olipop.jpg`, title: "Olipop", caption: "Product still", tags: ["food"], brandName: "Olipop" },
    { id: "storm-p5", mediaType: "image", mediaUrl: `${storm}/portfolio-05-fashion-blue-outfit.jpg`, title: "Fashion", caption: "Fashion still", tags: ["fashion"] },
  ],
  videos: [
    { id: "storm-v1", mediaType: "video", mediaUrl: `${storm}/portfolio-video-01-crest.mp4`, posterUrl: `${storm}/portfolio-video-01-crest-poster.jpg`, title: "Crest review", caption: "Product video", tags: ["ugc"], brandName: "Crest", durationSeconds: 46 },
    { id: "storm-v2", mediaType: "video", mediaUrl: `${storm}/portfolio-video-02-body-wash.mp4`, posterUrl: `${storm}/portfolio-video-02-body-wash-poster.jpg`, title: "Body wash", caption: "Product video", tags: ["ugc"], durationSeconds: 32 },
    { id: "storm-v3", mediaType: "video", mediaUrl: `${storm}/portfolio-video-03-snack-box.mp4`, posterUrl: `${storm}/portfolio-video-03-snack-box-poster.jpg`, title: "Snack box", caption: "Product video", tags: ["ugc"], durationSeconds: 30 },
    { id: "storm-v4", mediaType: "video", mediaUrl: `${storm}/portfolio-video-04-face-wash.mp4`, posterUrl: `${storm}/portfolio-video-04-face-wash-poster.jpg`, title: "Face wash", caption: "Product video", tags: ["ugc"], durationSeconds: 30 },
  ],
  brands: ["Crest", "Caress", "Snack House", "CeraVe", "Olipop"],
  testimonials: [],
  services: [
    { id: "storm-s1", name: "UGC video", description: "Short product video for brand channels or ads.", startingPrice: 150, currency: "USD", rateVisibility: "show_price", turnaround: "Turnaround to be confirmed", featured: true },
    { id: "storm-s2", name: "Product stills", description: "Photo set for a product or look.", rateVisibility: "on_request" },
    { id: "storm-s3", name: "Voice-over", rateVisibility: "on_request" },
  ],
  publishedAt: "2026-12-31",
  updatedAt: "2026-12-31",
};

export const GIGI_PROFILE: CreatorProfile = {
  id: "demo-gigi",
  slug: "giovana-schmitz",
  status: "published",
  isDemo: true,
  displayName: "Giovana Schmitz",
  handle: "@gigischmitz_",
  headline: "Fashion, Beauty and Lifestyle Creator",
  photoUrl: `${gigi}/post-06-DgARKKDjdvm.jpg`,
  location: "Geneva, Switzerland",
  niches: ["Fashion", "Beauty", "Lifestyle"],
  intro: "Fashion, beauty and travel from Geneva.",
  bio: "Fashion, beauty and travel from Geneva.",
  about: "Brazilian fashion, beauty and lifestyle creator based in Geneva. Public posts cover outfits, beauty finds, and travel.",
  contactEmail: "contact@gigischmitz.com",
  showContactEmail: true,
  ugcCapabilities: [],
  layoutPreset: "sponsored_posts",
  sectionVisibility: { ...DEFAULT_VISIBILITY, capabilities: false, services: false },
  sectionOrder: [...DEFAULT_ORDER],
  socials: [
    { platform: "instagram", url: "https://www.instagram.com/gigischmitz_/", handle: "gigischmitz_" },
    { platform: "threads", url: "https://www.threads.com/@gigischmitz_", handle: "gigischmitz_" },
  ],
  metrics: [
    {
      platform: "instagram",
      key: "followers",
      label: "Instagram followers",
      value: "503,901",
      source: "public_info",
      sourceNote: "Publicly available information, as of 25 Dec 2026",
      asOf: "2026-12-25",
    },
  ],
  audience: null,
  photos: [
    "post-01-Dhdg9ilDxqL.jpg",
    "post-02-DhTG0NvxlBU.jpg",
    "post-03-Dg0ALSANv-l.jpg",
    "post-04-Dguy0c6qJD_.jpg",
    "post-05-DgsRBQJKeXU.jpg",
    "post-06-DgARKKDjdvm.jpg",
    "post-07-Df2XMXrN2l9.jpg",
    "post-08-DfrtFA7tSBy.jpg",
    "post-09-DfXcpjhN9gI.jpg",
    "post-10-DfM3Bb3tC3a.jpg",
    "post-11-DfHZw6MtW25.jpg",
    "post-12-DfASMsxtvXz.jpg",
    "post-13-DeZmKrWNtoR.jpg",
  ].map((file, i) => ({
    id: `gigi-p${i + 1}`,
    mediaType: "image" as const,
    mediaUrl: `${gigi}/${file}`,
    title: `Look ${i + 1}`,
    caption: "Public Instagram still",
    tags: ["fashion"],
  })),
  videos: [],
  brands: ["Chantecaille", "H&M", "Sephora Switzerland", "Babyboo"],
  testimonials: [],
  services: [],
  publishedAt: "2026-12-31",
  updatedAt: "2026-12-31",
};

export function getDemoProfile(slug: string): CreatorProfile | null {
  if (slug === "storm") return STORM_PROFILE;
  if (slug === "giovana-schmitz") return GIGI_PROFILE;
  return null;
}
