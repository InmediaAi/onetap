import { engagementScore, isPhotoType, isReelType } from "./format";
import type { PortfolioItem, Suggestion } from "./types";

const TEXT_HEAVY = /\b(screenshot|screen shot|link in bio|giveaway|% off|sale ends|swipe up|discount code)\b/i;

export function engagementRank(item: Suggestion, followers?: number): number {
  const audience = item.followers ?? followers;
  const engagement = engagementScore(item.likeCount, item.commentsCount, audience);
  const views = item.viewCount && audience ? item.viewCount / audience : item.viewCount ? item.viewCount / 1000 : 0;
  return engagement + views;
}

export function rankSuggestions(items: Suggestion[], followers?: number): Suggestion[] {
  return [...items].sort((a, b) => {
    const score = engagementRank(b, followers) - engagementRank(a, followers);
    if (score) return score;
    return String(b.timestamp || b.date).localeCompare(String(a.timestamp || a.date));
  });
}

export function looksTextHeavy(item: Suggestion): boolean {
  return TEXT_HEAVY.test(item.caption || "");
}

function dedupe(items: Suggestion[]): Suggestion[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.id || item.permalink || item.mediaUrl || "";
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function autoPickShowcase(items: Suggestion[], followers?: number): { reels: Suggestion[]; photos: Suggestion[] } {
  const ranked = rankSuggestions(dedupe(items), followers);
  return {
    reels: ranked.filter((item) => isReelType(item.mediaType, item.permalink)).slice(0, 6),
    photos: ranked.filter((item) => isPhotoType(item.mediaType, item.permalink) && !looksTextHeavy(item)).slice(0, 9),
  };
}

export function suggestionToPortfolio(item: Suggestion, mediaUrl: string, posterUrl?: string): PortfolioItem {
  const video = isReelType(item.mediaType, item.permalink);
  return {
    id: crypto.randomUUID(),
    mediaType: video ? "video" : "image",
    mediaUrl,
    posterUrl,
    title: item.caption.slice(0, 80) || (video ? "Reel" : "Still"),
    caption: item.caption,
    tags: video ? ["ugc"] : ["lookbook"],
    sourceNote: item.source,
    permalink: item.permalink,
    instagramMediaId: item.id.startsWith("ig-") ? undefined : item.id,
    visible: true,
  };
}
