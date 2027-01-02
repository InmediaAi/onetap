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
function repairImported(item: PortfolioItem): PortfolioItem {
  const imported =
    /instagram/i.test(item.sourceNote || "") ||
    Boolean(item.permalink) ||
    Boolean(item.instagramMediaId) ||
    (item.tags || []).some((tag) => tag === "lookbook" || tag === "ugc");
  if (imported && item.workKind === "sample") return { ...item, workKind: undefined };
  return item;
}

function playable(item: PortfolioItem): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(item.mediaUrl || "");
}

export function ownMediaOnly(profile: CreatorProfile): CreatorProfile {
  if (profile.isDemo) return profile;
  const photos = (profile.photos || []).filter((item) => keepItem(item, false)).map(repairImported);
  const videos = (profile.videos || []).filter((item) => keepItem(item, false)).map(repairImported);
  const stills = videos.filter((item) => !playable(item)).map((item) => ({ ...item, mediaType: "image" as const }));
  return {
    ...profile,
    photoUrl: isDemoAsset(profile.photoUrl) ? undefined : profile.photoUrl,
    photos: [...photos, ...stills],
    videos: videos.filter((item) => playable(item)),
    suggestions: (profile.suggestions || []).filter((item) => keepSuggestion(item, false)),
    caseStudies: (profile.caseStudies || []).map((item) =>
      isDemoAsset(item.imageUrl) ? { ...item, imageUrl: undefined } : item,
    ),
  };
}
