import { engagementScore, isPhotoType, isReelType } from "./format";
import type { PortfolioItem, Suggestion } from "./types";

export function rankSuggestions(items: Suggestion[], followers?: number): Suggestion[] {
  return [...items].sort((a, b) => {
    const scoreA = engagementScore(a.likeCount, a.commentsCount, a.followers ?? followers);
    const scoreB = engagementScore(b.likeCount, b.commentsCount, b.followers ?? followers);
    return scoreB - scoreA;
  });
}

export function autoPickShowcase(items: Suggestion[], followers?: number): { reels: Suggestion[]; photos: Suggestion[] } {
  const ranked = rankSuggestions(items, followers);
  return {
    reels: ranked.filter((item) => isReelType(item.mediaType)).slice(0, 6),
    photos: ranked.filter((item) => isPhotoType(item.mediaType)).slice(0, 9),
  };
}

export function suggestionToPortfolio(item: Suggestion, mediaUrl: string, posterUrl?: string): PortfolioItem {
  const video = isReelType(item.mediaType);
  return {
    id: crypto.randomUUID(),
    mediaType: video ? "video" : "image",
    mediaUrl,
    posterUrl,
    title: item.caption.slice(0, 80) || (video ? "Reel" : "Still"),
    caption: item.caption,
    tags: video ? ["ugc"] : ["lookbook"],
    workKind: "sample",
    sourceNote: item.source,
    permalink: item.permalink,
    instagramMediaId: item.id.startsWith("ig-") ? undefined : item.id,
    visible: true,
  };
}
