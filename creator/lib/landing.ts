export const LANDING_VIDEO =
  "https://res.cloudinary.com/y4volywi/video/upload/f_auto,q_auto/v1798881808/onetap-creator/landing/what-you-get.mp4";

export const LANDING_POSTER =
  "https://res.cloudinary.com/y4volywi/video/upload/so_0,q_auto,f_jpg/v1798881808/onetap-creator/landing/what-you-get.jpg";

export const MIN_LIVE_CREATORS = 4;

export const DEMO_SLUGS = new Set(["storm", "giovana-schmitz", "mira-solenne"]);

export interface LandingCreator {
  slug: string;
  name: string;
  niche: string;
  city: string;
  photoUrl?: string;
  example?: boolean;
}

export const HANDLE_CHIPS = [
  { label: "@mira.solenne", value: "https://www.instagram.com/mira.solenne" },
  { label: "@aya.renner", value: "https://www.instagram.com/aya.renner" },
  { label: "@noor.elin", value: "https://www.tiktok.com/@noor.elin" },
  { label: "@lila.voss", value: "https://www.youtube.com/@lilavoss" },
  { label: "@clara.mendes", value: "https://x.com/claramendes" },
] as const;

export const EXAMPLE_CREATORS: LandingCreator[] = [
  { slug: "mira-solenne", name: "Mira Solenne", niche: "Fashion & stills", city: "Lisbon", example: true },
  { slug: "aya-renner", name: "Aya Renner", niche: "Beauty", city: "Copenhagen", example: true },
  { slug: "noor-elin", name: "Noor Elin", niche: "UGC", city: "Amsterdam", example: true },
  { slug: "lila-voss", name: "Lila Voss", niche: "Fashion", city: "Paris", example: true },
  { slug: "sena-okada", name: "Sena Okada", niche: "Beauty", city: "Seoul", example: true },
  { slug: "clara-mendes", name: "Clara Mendes", niche: "UGC", city: "São Paulo", example: true },
];

export function landingExamplesAllowed(): boolean {
  const flag = (process.env.CREATOR_DEMO || "").trim().toLowerCase();
  if (flag === "1" || flag === "true" || flag === "yes" || flag === "on") return true;
  return process.env.VERCEL_ENV !== "production";
}

export function nicheLabel(niches: string[] | undefined, fallback = "Creator"): string {
  const first = (niches || []).map((item) => item.trim()).find(Boolean);
  return first || fallback;
}
