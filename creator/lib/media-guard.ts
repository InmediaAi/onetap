import type { CreatorProfile, PortfolioItem, Suggestion } from "./types";

const DEMO_PREFIXES = ["/demo/storm/", "/demo/gigi/", "/demo/landing/"];

export function isDemoAsset(url?: string | null): boolean {
  const value = String(url || "");
  return DEMO_PREFIXES.some((prefix) => value.includes(prefix));
}

function keepItem(item: PortfolioItem, allowDemo: boolean): boolean {
  if (allowDemo) return true;
  return !isDemoAsset(item.mediaUrl) && !isDemoAsset(item.posterUrl);
}

function keepSuggestion(item: Suggestion, allowDemo: boolean): boolean {
  if (allowDemo) return true;
  return !isDemoAsset(item.mediaUrl) && !isDemoAsset(item.thumbnailUrl);
}

/** Demo stills and reels stay on demo pages. A real creator never inherits them. */
export function ownMediaOnly(profile: CreatorProfile): CreatorProfile {
  if (profile.isDemo) return profile;
  return {
    ...profile,
    photoUrl: isDemoAsset(profile.photoUrl) ? undefined : profile.photoUrl,
    photos: (profile.photos || []).filter((item) => keepItem(item, false)),
    videos: (profile.videos || []).filter((item) => keepItem(item, false)),
    suggestions: (profile.suggestions || []).filter((item) => keepSuggestion(item, false)),
    caseStudies: (profile.caseStudies || []).map((item) =>
      isDemoAsset(item.imageUrl) ? { ...item, imageUrl: undefined } : item,
    ),
  };
}
