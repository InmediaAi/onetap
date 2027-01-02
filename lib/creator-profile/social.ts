import type { SocialPlatform } from "./types";

const HOSTS: Record<SocialPlatform, string[]> = {
  instagram: ["instagram.com", "www.instagram.com"],
  tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
  youtube: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  threads: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"],
  other: [],
};

export interface ParsedHandle {
  platform: SocialPlatform;
  url: string;
  handle: string;
}

function stripAt(value: string): string {
  return value.replace(/^@/, "").replace(/\/+$/, "");
}

export function parseSocialInput(platform: SocialPlatform, raw: string): ParsedHandle | null {
  const input = raw.trim();
  if (!input) return null;

  if (!/^https?:\/\//i.test(input) && !input.includes(".")) {
    const handle = stripAt(input);
    if (!handle) return null;
    return { platform, handle, url: canonicalUrl(platform, handle) };
  }

  let url: URL;
  try {
    url = new URL(input.startsWith("http") ? input : `https://${input}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  url.protocol = "https:";

  const host = url.hostname.toLowerCase();
  const allowed = HOSTS[platform];
  if (platform !== "other" && allowed.length && !allowed.includes(host)) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  let handle = "";
  if (platform === "youtube") {
    if (parts[0] === "channel" || parts[0] === "c" || parts[0] === "user") handle = parts[1] ?? "";
    else if (parts[0]?.startsWith("@")) handle = stripAt(parts[0]);
    else handle = stripAt(parts[0] ?? "");
  } else if (platform === "tiktok") {
    handle = stripAt(parts[0] ?? "");
  } else {
    handle = stripAt(parts[0] ?? "");
  }
  if (!handle) return null;
  return { platform, handle, url: canonicalUrl(platform, handle, url.toString()) };
}

export function canonicalUrl(platform: SocialPlatform, handle: string, fallback?: string): string {
  const h = stripAt(handle);
  switch (platform) {
    case "instagram":
      return `https://www.instagram.com/${h}/`;
    case "tiktok":
      return `https://www.tiktok.com/@${h}`;
    case "youtube":
      return h.startsWith("UC") && h.length > 20
        ? `https://www.youtube.com/channel/${h}`
        : `https://www.youtube.com/@${h}`;
    case "x":
      return `https://x.com/${h}`;
    case "threads":
      return `https://www.threads.com/@${h}`;
    default:
      return fallback ?? `https://${h}`;
  }
}

export function fetcherFlags() {
  return {
    youtube: Boolean(process.env.YOUTUBE_API_KEY),
    x: Boolean(process.env.X_BEARER_TOKEN || process.env.TWITTER_BEARER_TOKEN),
    instagram: false,
    tiktok: false,
  };
}
