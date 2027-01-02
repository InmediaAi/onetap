import "server-only";
import { parsePastedLinks, parseSocialInput, type ParsedHandle } from "./social";
import type { Metric, SocialPlatform, Suggestion } from "./types";

export interface LookupField {
  label: string;
  value: string;
  source: string;
  date: string;
}

export interface LookupLink {
  platform: SocialPlatform;
  handle: string;
  url: string;
  displayName?: string;
  biography?: string;
  avatarUrl?: string;
  fields: LookupField[];
  suggestions: Suggestion[];
  note: string;
  fetched: boolean;
}

export interface LookupResult {
  handle: string;
  displayName: string;
  intro: string;
  avatarUrl?: string;
  links: LookupLink[];
  suggestions: Suggestion[];
  emptyPrompts: string[];
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function graphLabel(date = today()): string {
  return `Public, via Instagram API, ${date}`;
}

function cleanEnv(value: string | undefined): string {
  return (value || "").trim().replace(/^['"]|['"]$/g, "");
}

function field(label: string, value: string, source: string): LookupField {
  return { label, value, source, date: today() };
}

function safeInstagramMediaUrl(value: unknown): string {
  const url = String(value || "");
  if (!url.startsWith("https://")) return "";
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (
      host.endsWith(".cdninstagram.com") ||
      host.endsWith(".fbcdn.net") ||
      host === "instagram.com" ||
      host.endsWith(".instagram.com")
    ) {
      return url;
    }
  } catch {
    return "";
  }
  return "";
}

function safeHandle(handle: string): string {
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : "";
}

function safeAccountId(value: string): string {
  return /^\d{5,32}$/.test(value) ? value : "";
}

export function instagramGraphReady(): boolean {
  return Boolean(process.env.IG_GRAPH_ACCESS_TOKEN?.trim() && safeAccountId(process.env.IG_BUSINESS_ACCOUNT_ID?.trim() || ""));
}

function graphFailure(data: { error?: { message?: string; code?: number } } | null): string {
  const message = String(data?.error?.message || "");
  if (/personal account|not a business|not an instagram business|user is not a business/i.test(message)) {
    return "That Instagram account is a personal account, so public Graph data is unavailable. Add the details yourself.";
  }
  if (data?.error?.code === 110 || /invalid user id|does not exist|cannot be loaded|unsupported get request|not found/i.test(message)) {
    return "Instagram Graph API could not find a Business or Creator account for that handle. Add the details yourself.";
  }
  if (data?.error?.code === 190 || /session has expired|error validating access token|invalid oauth|access token/i.test(message)) {
    return "Instagram Graph API access has expired or is no longer valid. Add the details yourself.";
  }
  return "Instagram Graph API did not return that profile. Add the details yourself.";
}

async function fetchInstagram(parsed: ParsedHandle): Promise<LookupLink> {
  const token = cleanEnv(process.env.IG_GRAPH_ACCESS_TOKEN).replace(/^Bearer\s+/i, "");
  const accountId = safeAccountId(cleanEnv(process.env.IG_BUSINESS_ACCOUNT_ID));
  if (!token || !accountId) {
    console.error("instagram lookup skipped", {
      hasToken: Boolean(token),
      accountIdConfigured: Boolean(cleanEnv(process.env.IG_BUSINESS_ACCOUNT_ID)),
      accountIdAccepted: Boolean(accountId),
    });
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "Instagram public lookup is not available yet. We saved the handle. Add the rest yourself. We never ask for your Instagram password.",
    };
  }
  const handle = safeHandle(parsed.handle);
  if (!handle) {
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "That Instagram handle could not be read. Add the details yourself.",
    };
  }
  const mediaFields = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count";
  const discovery = (extra: string) =>
    `business_discovery.username(${handle}){username,name,biography,profile_picture_url,followers_count,follows_count,media_count,website,media.limit(24){${mediaFields}${extra}}}`;
  type GraphLookup = {
    error?: { message?: string; code?: number };
    business_discovery?: {
      name?: string;
      biography?: string;
      profile_picture_url?: string;
      followers_count?: number;
      follows_count?: number;
      media_count?: number;
      website?: string;
      media?: { data?: Record<string, unknown>[] };
    };
  };
  const readGraph = async (fields: string) => {
    const url = new URL(`https://graph.facebook.com/v27.0/${accountId}`);
    url.searchParams.set("fields", fields);
    const response = await fetch(url, {
      headers: { accept: "application/json", authorization: `Bearer ${token}` },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = (await response.json().catch(() => null)) as GraphLookup | null;
    return { response, data };
  };
  try {
    let { response, data } = await readGraph(discovery(",media_product_type,view_count,children{media_type,media_url,thumbnail_url}"));
    if ((!response.ok || data?.error) && /view_count|media_product_type|children/i.test(data?.error?.message || "")) {
      ({ response, data } = await readGraph(discovery("")));
    }
    if (!response.ok || data?.error || !data?.business_discovery) {
      console.error("instagram graph lookup failed", {
        status: response.status,
        code: data?.error?.code ?? null,
        message: data?.error?.message ?? "no business_discovery",
      });
      return { ...parsed, fields: [], suggestions: [], fetched: false, note: graphFailure(data) };
    }
    const profile = data.business_discovery;
    const date = today();
    const source = graphLabel(date);
    const fieldsOut: LookupField[] = [];
    if (profile.name) fieldsOut.push(field("Name", String(profile.name).slice(0, 80), source));
    if (profile.biography) fieldsOut.push(field("Bio", String(profile.biography).slice(0, 280), source));
    if (profile.profile_picture_url) fieldsOut.push(field("Avatar", "Profile photo", source));
    if (profile.followers_count != null) fieldsOut.push(field("Instagram followers", String(profile.followers_count), source));
    if (profile.media_count != null) fieldsOut.push(field("Posts", String(profile.media_count), source));
    const media = Array.isArray(profile.media?.data) ? profile.media.data : [];
    const followers = Number(profile.followers_count) || 0;
    const rates = media
      .map((item) => {
        const likes = Number(item.like_count);
        const comments = Number(item.comments_count);
        if (!followers || item.like_count == null || item.comments_count == null) return null;
        if (!Number.isFinite(likes) || !Number.isFinite(comments)) return null;
        return ((likes + comments) / followers) * 100;
      })
      .filter((value): value is number => value != null);
    if (rates.length) {
      const avg = rates.reduce((sum, value) => sum + value, 0) / rates.length;
      fieldsOut.push(field("Average engagement rate", `${avg.toFixed(2)}%`, source));
    }
    const suggestions: Suggestion[] = media.slice(0, 24).flatMap((item, index) => {
      const permalink = /^https:\/\/(www\.)?instagram\.com\//.test(String(item.permalink || ""))
        ? String(item.permalink)
        : "";
      const children = item.children && typeof item.children === "object" && Array.isArray((item.children as { data?: unknown[] }).data)
        ? ((item.children as { data: Record<string, unknown>[] }).data)
        : [];
      const firstChild = children[0];
      const carousel = String(item.media_type || "").toUpperCase() === "CAROUSEL_ALBUM";
      const thumbnailUrl = safeInstagramMediaUrl(item.thumbnail_url || firstChild?.thumbnail_url || item.media_url || firstChild?.media_url);
      const mediaUrl = safeInstagramMediaUrl((carousel ? firstChild?.media_url : item.media_url) || item.media_url || firstChild?.media_url);
      if (!permalink && !thumbnailUrl && !mediaUrl) return [];
      const likes = Number(item.like_count);
      const comments = Number(item.comments_count);
      const product = String(item.media_product_type || "");
      const graphType = String(item.media_type || "IMAGE").toUpperCase();
      const reel = graphType !== "IMAGE" && graphType !== "CAROUSEL_ALBUM" && (product.toUpperCase() === "REELS" || graphType === "VIDEO" || graphType === "REELS");
      return [
        {
          id: String(item.id || `ig-${index}`),
          caption: String(item.caption || "Recent post").slice(0, 280),
          mediaType: reel ? "VIDEO" : carousel ? "CAROUSEL_ALBUM" : graphType === "IMAGE" ? "IMAGE" : String(item.media_type || "IMAGE"),
          mediaUrl,
          thumbnailUrl,
          permalink,
          source,
          date,
          likeCount: Number.isFinite(likes) ? likes : undefined,
          commentsCount: Number.isFinite(comments) ? comments : undefined,
          timestamp: item.timestamp ? String(item.timestamp) : undefined,
          followers: followers || undefined,
          viewCount: Number.isFinite(Number(item.view_count)) ? Number(item.view_count) : undefined,
        },
      ];
    });
    return {
      ...parsed,
      displayName: profile.name ? String(profile.name).slice(0, 80) : undefined,
      biography: profile.biography ? String(profile.biography).slice(0, 600) : undefined,
      avatarUrl: safeInstagramMediaUrl(profile.profile_picture_url) || undefined,
      fields: fieldsOut,
      suggestions,
      fetched: true,
      note: source,
    };
  } catch (err) {
    console.error("instagram graph lookup error", err instanceof Error ? err.message : "request failed");
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "Instagram Graph API did not return that profile. Add the details yourself.",
    };
  }
}

async function fetchYouTube(parsed: ParsedHandle): Promise<LookupLink> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key) {
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "YouTube lookup is off until YOUTUBE_API_KEY is set. Enter stats yourself.",
    };
  }
  const handle = parsed.handle.replace(/^@/, "");
  const byHandle = new URL("https://www.googleapis.com/youtube/v3/channels");
  byHandle.searchParams.set("part", "snippet,statistics");
  if (handle.startsWith("UC") && handle.length > 20) byHandle.searchParams.set("id", handle);
  else byHandle.searchParams.set("forHandle", handle);
  byHandle.searchParams.set("key", key);
  try {
    const res = await fetch(byHandle, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const data = (await res.json()) as {
      items?: { snippet?: { title?: string; description?: string }; statistics?: Record<string, string> }[];
    };
    const item = data.items?.[0];
    if (!res.ok || !item) {
      return {
        ...parsed,
        fields: [],
        suggestions: [],
        fetched: false,
        note: "YouTube did not return public stats for that channel. Enter them yourself.",
      };
    }
    const date = today();
    const source = `YouTube Data API, ${date}`;
    const fieldsOut: LookupField[] = [];
    if (item.snippet?.title) fieldsOut.push(field("Channel name", item.snippet.title, source));
    const stats = item.statistics ?? {};
    if (stats.subscriberCount && stats.hiddenSubscriberCount !== "true") {
      fieldsOut.push(field("YouTube subscribers", stats.subscriberCount, source));
    }
    if (stats.viewCount) fieldsOut.push(field("YouTube channel views", stats.viewCount, source));
    if (stats.videoCount) fieldsOut.push(field("YouTube videos", stats.videoCount, source));
    return {
      ...parsed,
      displayName: item.snippet?.title,
      biography: item.snippet?.description?.slice(0, 280),
      fields: fieldsOut,
      suggestions: [],
      fetched: true,
      note: source,
    };
  } catch {
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "YouTube did not return public stats for that channel. Enter them yourself.",
    };
  }
}

async function fetchX(parsed: ParsedHandle): Promise<LookupLink> {
  const token = process.env.X_BEARER_TOKEN?.trim();
  if (!token) {
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "X lookup is off until X_BEARER_TOKEN is set. Enter stats yourself.",
    };
  }
  const url = new URL(`https://api.x.com/2/users/by/username/${encodeURIComponent(parsed.handle)}`);
  url.searchParams.set("user.fields", "public_metrics,name,description");
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as {
      data?: { name?: string; description?: string; public_metrics?: { followers_count?: number } };
    };
    if (!res.ok || !data.data) {
      return {
        ...parsed,
        fields: [],
        suggestions: [],
        fetched: false,
        note: "X did not return public stats for that handle. Enter them yourself.",
      };
    }
    const date = today();
    const source = `X API, ${date}`;
    const fieldsOut: LookupField[] = [];
    if (data.data.name) fieldsOut.push(field("Display name", data.data.name, source));
    if (data.data.description) fieldsOut.push(field("Bio", data.data.description.slice(0, 280), source));
    if (typeof data.data.public_metrics?.followers_count === "number") {
      fieldsOut.push(field("X followers", String(data.data.public_metrics.followers_count), source));
    }
    return {
      ...parsed,
      displayName: data.data.name,
      biography: data.data.description?.slice(0, 280),
      fields: fieldsOut,
      suggestions: [],
      fetched: true,
      note: source,
    };
  } catch {
    return {
      ...parsed,
      fields: [],
      suggestions: [],
      fetched: false,
      note: "X did not return public stats for that handle. Enter them yourself.",
    };
  }
}

function manual(parsed: ParsedHandle, label: string): LookupLink {
  return {
    ...parsed,
    fields: [],
    suggestions: [],
    fetched: false,
    note: `${label} stats stay manual. We saved the handle only. We never ask for a social password.`,
  };
}

export async function lookupLinks(text: string): Promise<LookupResult | { error: string }> {
  const { e2eLookup } = await import("./e2e-lookup");
  const mocked = e2eLookup(text);
  if (mocked) return mocked;
  const parsed = parsePastedLinks(text);
  if (!parsed.length) {
    const single = parseSocialInput("instagram", text);
    if (!single) return { error: "Paste an Instagram, TikTok, YouTube, or X link." };
    parsed.push(single);
  }
  const links: LookupLink[] = [];
  for (const item of parsed) {
    if (item.platform === "instagram") links.push(await fetchInstagram(item));
    else if (item.platform === "youtube") links.push(await fetchYouTube(item));
    else if (item.platform === "x") links.push(await fetchX(item));
    else if (item.platform === "tiktok") links.push(manual(item, "TikTok"));
    else links.push(manual(item, "This"));
  }
  const primary = links[0];
  const displayName = links.find((link) => link.displayName)?.displayName || "";
  const intro = links.find((link) => link.biography)?.biography || "";
  const avatarUrl = links.find((link) => link.avatarUrl)?.avatarUrl;
  const suggestions = links.flatMap((link) => link.suggestions);
  const emptyPrompts: string[] = [];
  if (!links.some((link) => link.fields.some((item) => /follower|subscriber/i.test(item.label)))) {
    emptyPrompts.push("Add your follower count — shown as self-reported");
  }
  return {
    handle: primary.handle,
    displayName,
    intro,
    avatarUrl,
    links,
    suggestions,
    emptyPrompts,
  };
}

export function metricsFromLookup(result: LookupResult): Metric[] {
  const metrics: Metric[] = [];
  for (const link of result.links) {
    for (const item of link.fields) {
      if (!/follower|subscriber|engagement|posts|views|videos/i.test(item.label)) continue;
      metrics.push({
        platform: link.platform,
        key: item.label.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        label: item.label,
        value: item.value,
        source: "public_info",
        sourceNote: `${item.source}`,
        asOf: item.date,
        visible: true,
      });
    }
  }
  return metrics;
}

export function stripSecrets<T>(payload: T): T {
  const text = JSON.stringify(payload);
  const secrets = [
    process.env.IG_GRAPH_ACCESS_TOKEN,
    process.env.YOUTUBE_API_KEY,
    process.env.X_BEARER_TOKEN,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.OPENAI_API_KEY,
  ].filter((value): value is string => Boolean(value && value.length > 8));
  if (secrets.some((secret) => text.includes(secret))) {
    throw new Error("Lookup failed.");
  }
  return payload;
}
