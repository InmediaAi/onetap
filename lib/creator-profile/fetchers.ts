import "server-only";
import { parseSocialInput, type ParsedHandle } from "./social";
import type { Metric, SocialPlatform } from "./types";

export interface FetchResult {
  platform: SocialPlatform;
  handle: string;
  url: string;
  displayName?: string;
  metrics: Metric[];
  note: string;
  fetched: boolean;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function publicMetric(
  platform: SocialPlatform,
  key: string,
  label: string,
  value: string,
): Metric {
  return {
    platform,
    key,
    label,
    value,
    source: "public_info",
    asOf: today(),
    visible: true,
  };
}

async function fetchYouTube(parsed: ParsedHandle): Promise<FetchResult> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    return {
      ...parsed,
      metrics: [],
      fetched: false,
      note: "YouTube lookup is off until YOUTUBE_API_KEY is set. Enter stats yourself.",
    };
  }
  const handle = parsed.handle.replace(/^@/, "");
  const byHandle = new URL("https://www.googleapis.com/youtube/v3/channels");
  byHandle.searchParams.set("part", "snippet,statistics");
  byHandle.searchParams.set("forHandle", handle);
  byHandle.searchParams.set("key", key);

  let res = await fetch(byHandle, { cache: "no-store" });
  let data = (await res.json()) as {
    items?: { snippet?: { title?: string }; statistics?: Record<string, string> }[];
  };
  if (!data.items?.length && handle.startsWith("UC")) {
    const byId = new URL("https://www.googleapis.com/youtube/v3/channels");
    byId.searchParams.set("part", "snippet,statistics");
    byId.searchParams.set("id", handle);
    byId.searchParams.set("key", key);
    res = await fetch(byId, { cache: "no-store" });
    data = (await res.json()) as typeof data;
  }
  const item = data.items?.[0];
  if (!res.ok || !item) {
    return {
      ...parsed,
      metrics: [],
      fetched: false,
      note: "YouTube did not return public stats for that channel. Enter them yourself.",
    };
  }
  const stats = item.statistics ?? {};
  const metrics: Metric[] = [];
  if (stats.subscriberCount && stats.hiddenSubscriberCount !== "true") {
    metrics.push(publicMetric("youtube", "subscribers", "YouTube subscribers", stats.subscriberCount));
  }
  if (stats.viewCount) {
    metrics.push(publicMetric("youtube", "views", "YouTube channel views", stats.viewCount));
  }
  if (stats.videoCount) {
    metrics.push(publicMetric("youtube", "videos", "YouTube videos", stats.videoCount));
  }
  return {
    ...parsed,
    displayName: item.snippet?.title,
    metrics,
    fetched: true,
    note: "Public YouTube numbers, labelled with today's date. Review before publishing.",
  };
}

async function fetchX(parsed: ParsedHandle): Promise<FetchResult> {
  const token = process.env.X_BEARER_TOKEN || process.env.TWITTER_BEARER_TOKEN;
  if (!token) {
    return {
      ...parsed,
      metrics: [],
      fetched: false,
      note: "X lookup is off until X_BEARER_TOKEN is set. Enter stats yourself.",
    };
  }
  const url = new URL(`https://api.x.com/2/users/by/username/${encodeURIComponent(parsed.handle)}`);
  url.searchParams.set("user.fields", "public_metrics,name");
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = (await res.json()) as {
    data?: { name?: string; public_metrics?: { followers_count?: number; tweet_count?: number } };
  };
  if (!res.ok || !data.data) {
    return {
      ...parsed,
      metrics: [],
      fetched: false,
      note: "X did not return public stats for that handle. Enter them yourself.",
    };
  }
  const metrics: Metric[] = [];
  const followers = data.data.public_metrics?.followers_count;
  if (typeof followers === "number") {
    metrics.push(publicMetric("x", "followers", "X followers", String(followers)));
  }
  return {
    ...parsed,
    displayName: data.data.name,
    metrics,
    fetched: true,
    note: "Public X numbers, labelled with today's date. Review before publishing.",
  };
}

function manualOnly(parsed: ParsedHandle, platformLabel: string): FetchResult {
  return {
    ...parsed,
    metrics: [],
    fetched: false,
    note: `${platformLabel} stats need an approved official API. We saved the handle only. Enter numbers yourself or upload an analytics screenshot. We never ask for your password.`,
  };
}

export async function fetchPublicSocial(
  platform: SocialPlatform,
  raw: string,
): Promise<FetchResult | { error: string }> {
  const parsed = parseSocialInput(platform, raw);
  if (!parsed) return { error: `That doesn't look like a valid ${platform} profile link.` };

  if (platform === "youtube") return fetchYouTube(parsed);
  if (platform === "x") return fetchX(parsed);
  if (platform === "instagram") return manualOnly(parsed, "Instagram");
  if (platform === "tiktok") return manualOnly(parsed, "TikTok");
  return {
    ...parsed,
    metrics: [],
    fetched: false,
    note: "Handle saved. Add any stats you want brands to see.",
  };
}
