import type { LookupResult } from "./fetchers";

const STILLS = [
  "/e2e/still-01.jpg",
  "/e2e/still-02.jpg",
  "/e2e/still-03.jpg",
  "/e2e/still-04.jpg",
  "/e2e/still-05.jpg",
  "/e2e/still-06.jpg",
  "/e2e/still-07.jpg",
  "/e2e/still-08.jpg",
  "/e2e/still-09.jpg",
];

export function e2eLookupEnabled(): boolean {
  if (process.env.VERCEL || process.env.VERCEL_ENV) return false;
  if (process.env.NODE_ENV === "production") return false;
  return process.env.CREATOR_E2E_MOCK === "1" || process.env.NODE_ENV === "development";
}

export function e2eLookup(text: string): LookupResult | null {
  if (!e2eLookupEnabled()) return null;
  if (!/e2e\.lena|lena\.vale/i.test(text)) return null;
  const date = "2027-01-02";
  const source = "Public, via Instagram API, 2027-01-02";
  const suggestions = [
    ...STILLS.map((url, index) => ({
      id: `e2e-photo-${index + 1}`,
      caption: index === 8 ? "Screenshot of a sale graphic" : `Studio still ${index + 1}`,
      mediaType: "IMAGE",
      mediaUrl: url,
      thumbnailUrl: url,
      permalink: `https://www.instagram.com/p/e2e${index + 1}/`,
      source,
      date,
      likeCount: 40 - index,
      commentsCount: 4,
      timestamp: `2026-12-${String(20 - index).padStart(2, "0")}T12:00:00+0000`,
      followers: 1200,
    })),
    ...[1, 2, 3, 4, 5, 6, 7].map((index) => ({
      id: `e2e-reel-${index}`,
      caption: `Studio reel ${index}`,
      mediaType: "VIDEO",
      mediaUrl: `/e2e/reel-0${index}.jpg`,
      thumbnailUrl: `/e2e/reel-0${index}.jpg`,
      permalink: `https://www.instagram.com/reel/e2e${index}/`,
      source,
      date,
      likeCount: 80 - index * 3,
      commentsCount: 6,
      viewCount: 900 - index * 20,
      timestamp: `2026-12-${String(18 - index).padStart(2, "0")}T12:00:00+0000`,
      followers: 1200,
    })),
  ];
  return {
    handle: "e2e.lena",
    displayName: "Lena Vale",
    intro: "Fashion and beauty films from a quiet studio. Natural light, unhurried pacing.",
    avatarUrl: "/e2e/portrait.jpg",
    links: [
      {
        platform: "instagram",
        handle: "e2e.lena",
        url: "https://www.instagram.com/e2e.lena/",
        displayName: "Lena Vale",
        biography: "Fashion and beauty films from a quiet studio. Natural light, unhurried pacing.",
        avatarUrl: "/e2e/portrait.jpg",
        fields: [{ label: "Name", value: "Lena Vale", source, date }],
        suggestions,
        note: source,
        fetched: true,
      },
    ],
    suggestions,
    emptyPrompts: [],
  };
}
