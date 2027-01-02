import { emptyProfile, type CreatorProfile } from "./types";

const storm = "/demo/storm";
const gigi = "/demo/gigi";

export const DEMO_SLUGS = ["storm", "giovana-schmitz", "mira-solenne"] as const;

export const STORM_PROFILE: CreatorProfile = emptyProfile({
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
  ugcCapabilities: ["Product photography", "Unboxing", "Short-form video", "Voice-overs", "Raw footage testimonials"],
  capabilities: {
    intro: "UGC videos and photos for fashion, beauty and skincare brands.",
    categories: "Fashion, beauty, skincare",
    formats: "Short-form video, product stills, voice-over",
  },
  socials: [
    { platform: "instagram", url: "https://www.instagram.com/_stormiam_ugc/", handle: "_stormiam_ugc" },
    { platform: "threads", url: "https://www.threads.com/@_stormiam_ugc", handle: "_stormiam_ugc" },
  ],
  photos: [
    { id: "storm-p1", mediaType: "image", mediaUrl: `${storm}/portfolio-01-portrait-orange-hair.jpg`, title: "Portrait", caption: "Public portfolio still", tags: ["portrait"] },
    { id: "storm-p2", mediaType: "image", mediaUrl: `${storm}/portfolio-02-about-selfie.jpg`, title: "About", caption: "Public portfolio still", tags: ["portrait"] },
    { id: "storm-p3", mediaType: "image", mediaUrl: `${storm}/portfolio-03-snack-box.jpg`, title: "Snack box", caption: "Product still", tags: ["food"] },
    { id: "storm-p4", mediaType: "image", mediaUrl: `${storm}/portfolio-04-olipop.jpg`, title: "Olipop", caption: "Product still", tags: ["food"], brandName: "Olipop" },
    { id: "storm-p5", mediaType: "image", mediaUrl: `${storm}/portfolio-05-fashion-blue-outfit.jpg`, title: "Fashion", caption: "Fashion still", tags: ["fashion"] },
  ],
  videos: [
    { id: "storm-v1", mediaType: "video", mediaUrl: `${storm}/portfolio-video-01-crest.mp4`, posterUrl: `${storm}/portfolio-video-01-crest-poster.jpg`, title: "Crest review", caption: "Product video", tags: ["ugc"], brandName: "Crest", durationSeconds: 46, workKind: "paid" },
    { id: "storm-v2", mediaType: "video", mediaUrl: `${storm}/portfolio-video-02-body-wash.mp4`, posterUrl: `${storm}/portfolio-video-02-body-wash-poster.jpg`, title: "Body wash", caption: "Product video", tags: ["ugc"], durationSeconds: 32, workKind: "sample" },
    { id: "storm-v3", mediaType: "video", mediaUrl: `${storm}/portfolio-video-03-snack-box.mp4`, posterUrl: `${storm}/portfolio-video-03-snack-box-poster.jpg`, title: "Snack box", caption: "Product video", tags: ["ugc"], durationSeconds: 30, workKind: "sample" },
    { id: "storm-v4", mediaType: "video", mediaUrl: `${storm}/portfolio-video-04-face-wash.mp4`, posterUrl: `${storm}/portfolio-video-04-face-wash-poster.jpg`, title: "Face wash", caption: "Product video", tags: ["ugc"], durationSeconds: 30, workKind: "sample" },
  ],
  brands: ["Crest", "Caress", "Snack House", "CeraVe", "Olipop"],
  services: [
    { id: "storm-s1", name: "UGC video", description: "Short product video for brand channels or ads.", startingPrice: 150, currency: "USD", rateVisibility: "show_price", turnaround: "Turnaround to be confirmed", featured: true, group: "ugc" },
    { id: "storm-s2", name: "Product stills", description: "Photo set for a product or look.", rateVisibility: "on_request", group: "ugc" },
    { id: "storm-s3", name: "Voice-over", rateVisibility: "on_request", group: "addon" },
  ],
  publishedAt: "2026-12-31",
  updatedAt: "2026-12-31",
});

export const GIGI_PROFILE: CreatorProfile = emptyProfile({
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
  layoutPreset: "sponsored_posts",
  sectionVisibility: {
    brands: true,
    photos: true,
    videos: true,
    gallery: true,
    capabilities: false,
    audience: true,
    caseStudies: true,
    testimonials: true,
    services: false,
    about: true,
    enquire: true,
  },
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
  brands: ["Chantecaille", "H&M", "Sephora Switzerland", "Babyboo"],
  publishedAt: "2026-12-31",
  updatedAt: "2026-12-31",
});

const miraNote = "Illustrative example. Not a real creator or real performance.";

export const MIRA_PROFILE: CreatorProfile = emptyProfile({
  id: "demo-mira",
  slug: "mira-solenne",
  status: "published",
  isDemo: true,
  displayName: "Mira Solenne",
  handle: "@mira.solenne",
  headline: "Fashion & beauty UGC",
  photoUrl: `${gigi}/profile.jpg`,
  location: "Lisbon",
  languages: ["English", "Portuguese"],
  niches: ["Fashion", "Beauty", "UGC"],
  intro:
    "Editorial UGC video and still photography for skincare, fashion, and fragrance houses. Natural light, calm pacing, built for brand channels and paid social.",
  bio: "Editorial UGC video and still photography for skincare, fashion, and fragrance houses.",
  about:
    "Based in Lisbon, Mira Solenne produces restrained, tactile visual stories for independent and heritage fashion, skincare, and fragrance brands. This profile is a fictional illustrative example.",
  capabilities: {
    intro: "End-to-end production for brand channels and paid social — concept, script, natural-light filming, and film-inspired colour grade.",
    categories: "Skincare, beauty, fashion, fragrance",
    lengths: "15s · 30s · 60s",
    scripting: "Included; A/B hook variations on request",
    formats: "9:16 vertical video, 4:5 stills, 1:1 product",
    delivery: "On-camera, voiceover (EN/PT), hands-only",
    rawFootage: "Available as a separate add-on",
  },
  ctaPrimary: "Work with me",
  ctaSecondary: "Watch reels",
  socials: [
    { platform: "instagram", url: "https://www.instagram.com/mira.solenne/", handle: "mira.solenne", label: "Instagram" },
    { platform: "tiktok", url: "https://www.tiktok.com/@mira.solenne", handle: "mira.solenne", label: "TikTok" },
    { platform: "shopmy", url: "https://shopmy.us/mirasolenne", label: "ShopMy" },
  ],
  metrics: [
    { platform: "instagram", key: "followers", label: "Instagram", value: "18.2k", source: "self_reported", sourceNote: `${miraNote} Self-reported.`, asOf: "2026-12-01" },
    { platform: "tiktok", key: "followers", label: "TikTok", value: "7.5k", source: "public_info", sourceNote: `${miraNote} Public.`, asOf: "2026-11-28" },
    { platform: "youtube", key: "subscribers", label: "YouTube", value: "1.2k", source: "self_reported", sourceNote: `${miraNote} Self-reported.`, asOf: "2026-12-15" },
    { platform: "instagram", key: "avg_reel_views", label: "Avg. IG Reel views", value: "6.4k", source: "self_reported", sourceNote: miraNote, asOf: "2026-12-01" },
    { platform: "tiktok", key: "avg_views", label: "Avg. TikTok views", value: "9.8k", source: "public_info", sourceNote: miraNote, asOf: "2026-11-28" },
    { platform: "instagram", key: "engagement", label: "IG engagement rate", value: "4.1%", source: "self_reported", sourceNote: miraNote, asOf: "2026-12-01" },
    { platform: "instagram", key: "reach", label: "Avg. monthly reach", value: "11k", source: "self_reported", sourceNote: miraNote, asOf: "2026-12-01" },
  ],
  audience: {
    genderSplit: [
      { label: "Women", percent: 82 },
      { label: "Men", percent: 15 },
      { label: "Other", percent: 3 },
    ],
    ageGroups: [
      { range: "25–34", percent: 46 },
      { range: "18–24", percent: 31 },
    ],
    topCountries: [
      { name: "Portugal", percent: 48 },
      { name: "Spain", percent: 14 },
      { name: "UK", percent: 11 },
    ],
    source: "self_reported",
    asOf: "2026-12-01",
  },
  videos: [
    { id: "mira-v1", mediaType: "video", mediaUrl: `${storm}/portfolio-video-01-crest.mp4`, posterUrl: `${gigi}/post-01-Dhdg9ilDxqL.jpg`, title: "Serum ritual", caption: "Skincare", tags: ["ugc", "beauty", "sponsored"], workKind: "paid", durationSeconds: 32 },
    { id: "mira-v2", mediaType: "video", mediaUrl: `${storm}/portfolio-video-02-body-wash.mp4`, posterUrl: `${gigi}/post-02-DhTG0NvxlBU.jpg`, title: "Morning GRWM", caption: "Beauty", tags: ["ugc", "beauty", "sponsored"], workKind: "paid", durationSeconds: 38 },
    { id: "mira-v3", mediaType: "video", mediaUrl: `${storm}/portfolio-video-03-snack-box.mp4`, posterUrl: `${gigi}/post-03-Dg0ALSANv-l.jpg`, title: "Sunlit unboxing", caption: "Unboxing", tags: ["ugc", "sponsored"], workKind: "paid", durationSeconds: 24 },
    { id: "mira-v4", mediaType: "video", mediaUrl: `${storm}/portfolio-video-04-face-wash.mp4`, posterUrl: `${gigi}/post-04-Dguy0c6qJD_.jpg`, title: "Tailoring edit", caption: "Styling", tags: ["ugc", "fashion", "sponsored"], workKind: "paid", durationSeconds: 45 },
    { id: "mira-v5", mediaType: "video", mediaUrl: `${storm}/portfolio-video-01-crest.mp4`, posterUrl: `${gigi}/post-05-DgsRBQJKeXU.jpg`, title: "Fragrance study", caption: "Fragrance", tags: ["ugc", "beauty"], workKind: "gifted", durationSeconds: 20 },
    { id: "mira-v6", mediaType: "video", mediaUrl: `${storm}/portfolio-video-02-body-wash.mp4`, posterUrl: `${gigi}/post-07-Df2XMXrN2l9.jpg`, title: "Lip balm demo", caption: "Beauty", tags: ["ugc", "beauty"], workKind: "sample", durationSeconds: 18 },
  ],
  photos: [
    { id: "mira-p1", mediaType: "image", mediaUrl: `${gigi}/post-06-DgARKKDjdvm.jpg`, title: "Limestone evening silk", caption: "Paid collaboration", tags: ["fashion"], workKind: "paid" },
    { id: "mira-p2", mediaType: "image", mediaUrl: `${gigi}/post-08-DfrtFA7tSBy.jpg`, title: "Botanical still life", caption: "Paid collaboration", tags: ["beauty"], workKind: "paid" },
    { id: "mira-p3", mediaType: "image", mediaUrl: `${gigi}/post-09-DfXcpjhN9gI.jpg`, title: "Espresso leather trench", caption: "Paid collaboration", tags: ["fashion"], workKind: "paid" },
    { id: "mira-p4", mediaType: "image", mediaUrl: `${gigi}/post-10-DfM3Bb3tC3a.jpg`, title: "Column portrait", caption: "Editorial still", tags: ["fashion"] },
    { id: "mira-p5", mediaType: "image", mediaUrl: `${gigi}/post-11-DfHZw6MtW25.jpg`, title: "City knit", caption: "Editorial still", tags: ["fashion"] },
    { id: "mira-p6", mediaType: "image", mediaUrl: `${gigi}/post-12-DfASMsxtvXz.jpg`, title: "Oil study", caption: "Editorial still", tags: ["beauty"] },
    { id: "mira-p7", mediaType: "image", mediaUrl: `${gigi}/post-13-DeZmKrWNtoR.jpg`, title: "Monochrome outerwear", caption: "Gifted", tags: ["fashion"], workKind: "gifted" },
    { id: "mira-p8", mediaType: "image", mediaUrl: `${storm}/portfolio-05-fashion-blue-outfit.jpg`, title: "After-dark flash", caption: "Sample", tags: ["fashion"], workKind: "sample" },
    { id: "mira-p9", mediaType: "image", mediaUrl: `${gigi}/post-01-Dhdg9ilDxqL.jpg`, title: "Leather & print", caption: "Sample", tags: ["fashion"], workKind: "sample" },
  ],
  brands: ["Maison Lune", "Velvet & Oak", "Aurelia Skin", "Casa Bruma", "Norda Beauty"],
  caseStudies: [
    { id: "mira-c1", brandName: "Maison Lune", title: "Sponsored · Paid", summary: "One sponsored Instagram Reel and Stories for the tailoring collection.", result: "Result: 12k reach · Self-reported · 19 Nov 2026", tags: ["Sponsored", "Paid"], imageUrl: `${gigi}/post-04-Dguy0c6qJD_.jpg` },
    { id: "mira-c2", brandName: "Casa Bruma", title: "UGC · Gifted", summary: "Two voiceover unboxing reels filmed in morning light for brand channels.", tags: ["UGC", "Gifted"], imageUrl: `${gigi}/post-08-DfrtFA7tSBy.jpg` },
  ],
  testimonials: [
    { id: "mira-t1", quote: "Clear briefs, quick turnaround, and videos that felt natural on camera.", authorName: "Illustrative contact", authorRole: "Brand Manager", brandName: "Aurelia Skin" },
    { id: "mira-t2", quote: "Mira understood our visual tone immediately and delivered every edit on time.", authorName: "Illustrative contact", authorRole: "Marketing Lead", brandName: "Maison Lune" },
  ],
  services: [
    { id: "mira-s1", name: "UGC Video, 30s", deliverables: "1 × 9:16 video · Script, edit, 1 revision · 5 days after product arrives · 3m organic use", startingPrice: 150, currency: "USD", rateVisibility: "show_price", group: "ugc", featured: true },
    { id: "mira-s2", name: "UGC Bundle, 3 Videos", deliverables: "3 × 9:16 videos · 3 hook variations · 2 revisions · 7 days · 3m organic use", startingPrice: 390, currency: "USD", rateVisibility: "show_price", group: "ugc" },
    { id: "mira-s3", name: "Editorial Product Stills", deliverables: "8 edited stills · Art direction, styling, 1 revision · 5 days · 6m organic use", rateVisibility: "on_request", group: "ugc" },
    { id: "mira-s4", name: "Sponsored Instagram Reel", deliverables: "1 Reel (up to 60s) · Concept, edit, 1 revision · Agreed date · 30d brand repost", startingPrice: 220, currency: "USD", rateVisibility: "show_price", group: "sponsored" },
    { id: "mira-s5", name: "Sponsored TikTok", deliverables: "1 TikTok (up to 60s) · Concept, edit, 1 revision · Agreed date · 30d brand repost", rateVisibility: "on_request", group: "sponsored" },
    { id: "mira-s6", name: "Raw footage (all clips)", startingPrice: 40, currency: "USD", rateVisibility: "show_price", group: "addon" },
    { id: "mira-s7", name: "Extra hook variation", startingPrice: 25, currency: "USD", rateVisibility: "show_price", group: "addon" },
    { id: "mira-s8", name: "Whitelisting / Spark Ads & Rush (48h)", rateVisibility: "on_request", group: "addon" },
  ],
  publishedAt: "2026-12-31",
  updatedAt: "2026-12-31",
});

export function getDemoProfile(slug: string): CreatorProfile | null {
  if (slug === "storm") return STORM_PROFILE;
  if (slug === "giovana-schmitz") return GIGI_PROFILE;
  if (slug === "mira-solenne") return MIRA_PROFILE;
  return null;
}
