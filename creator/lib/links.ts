import { MAX_PROFILE_LINKS, type LinkPlatform, type SocialLink } from "./types";

const HOST_MAP: { platform: LinkPlatform; hosts: string[] }[] = [
  { platform: "instagram", hosts: ["instagram.com", "www.instagram.com"] },
  { platform: "tiktok", hosts: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"] },
  { platform: "youtube", hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"] },
  { platform: "x", hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"] },
  { platform: "threads", hosts: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"] },
  { platform: "pinterest", hosts: ["pinterest.com", "www.pinterest.com", "pin.it"] },
  { platform: "linkedin", hosts: ["linkedin.com", "www.linkedin.com"] },
  { platform: "snapchat", hosts: ["snapchat.com", "www.snapchat.com"] },
  { platform: "substack", hosts: ["substack.com", "www.substack.com"] },
  { platform: "shopmy", hosts: ["shopmy.us", "www.shopmy.us", "shopmy.com", "www.shopmy.com"] },
  { platform: "ltk", hosts: ["shopltk.com", "www.shopltk.com", "liketoknow.it", "www.liketoknow.it"] },
  { platform: "amazon", hosts: ["amazon.com", "www.amazon.com", "amzn.to"] },
];

export const LINK_LABELS: Record<LinkPlatform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  threads: "Threads",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
  snapchat: "Snapchat",
  substack: "Substack",
  shopmy: "ShopMy",
  ltk: "LTK",
  amazon: "Amazon Storefront",
  website: "Website",
  custom: "Link",
  other: "Link",
};

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeHttpsUrl(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;
  try {
    const url = new URL(input.includes("://") ? input : `https://${input}`);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function detectLinkPlatform(raw: string): LinkPlatform {
  const url = normalizeHttpsUrl(raw);
  if (!url) return "custom";
  try {
    const host = new URL(url).hostname.toLowerCase();
    for (const entry of HOST_MAP) {
      if (entry.hosts.includes(host) || entry.hosts.some((item) => host.endsWith(`.${item}`))) {
        return entry.platform;
      }
    }
    if (host.endsWith(".substack.com")) return "substack";
    if (host.includes("amazon.")) return "amazon";
    return "website";
  } catch {
    return "custom";
  }
}

export function linkLabel(link: SocialLink): string {
  if (link.label?.trim()) return link.label.trim();
  return LINK_LABELS[link.platform] || "Link";
}

export function sanitizeLinks(input: unknown): SocialLink[] {
  if (!Array.isArray(input)) return [];
  const next: SocialLink[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const url = normalizeHttpsUrl(String(row.url || ""));
    if (!url) continue;
    const detected = detectLinkPlatform(url);
    const platform = (typeof row.platform === "string" ? row.platform : detected) as LinkPlatform;
    next.push({
      id: typeof row.id === "string" ? row.id : undefined,
      platform: platform || detected,
      url,
      handle: typeof row.handle === "string" ? row.handle : undefined,
      label: typeof row.label === "string" ? row.label.slice(0, 40) : undefined,
    });
    if (next.length >= MAX_PROFILE_LINKS) break;
  }
  return next;
}

export function linksFromPaste(text: string): SocialLink[] {
  return sanitizeLinks(
    text
      .split(/[\s,]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((url) => ({ url, platform: detectLinkPlatform(url) })),
  );
}
