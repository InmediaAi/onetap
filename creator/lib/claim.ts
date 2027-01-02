import "server-only";
import { lookupLinks, metricsFromLookup } from "./fetchers";
import { isReelType, isValidSlug, slugify } from "./format";
import { getOwnerProfile, saveOwnerProfile, slugAvailable } from "./store";
import { linksFromPaste } from "./links";
import { emptyProfile, type CreatorProfile } from "./types";
import { draftFromPublic } from "./draft-copy";
import { choosePortrait } from "./portrait";
import { ownMediaOnly } from "./media-guard";
import { copyRemoteMedia } from "./media-copy";

function prettyHandle(handle: string): string {
  return handle
    .replace(/[._]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

export function needsImport(profile: CreatorProfile | null): boolean {
  if (!profile) return true;
  if (profile.status === "published" || profile.showcaseDone) return false;
  return !(profile.suggestions || []).length || !profile.handle || !profile.socials.length;
}

async function copyProfileMedia(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  let photoUrl = profile.photoUrl;
  if (photoUrl) {
    const copied = await copyRemoteMedia(userId, photoUrl, "image");
    photoUrl = copied.url;
  }
  const suggestions = [];
  for (const item of profile.suggestions || []) {
    const source = item.mediaUrl || item.thumbnailUrl || "";
    const video = isReelType(item.mediaType, item.permalink);
    const copied = source ? await copyRemoteMedia(userId, source, video ? "video" : "image") : { url: source, copied: false };
    let thumbnailUrl = item.thumbnailUrl;
    if (item.thumbnailUrl && item.thumbnailUrl !== source) {
      thumbnailUrl = (await copyRemoteMedia(userId, item.thumbnailUrl, "image")).url;
    } else if (!video && copied.url) {
      thumbnailUrl = copied.url;
    }
    suggestions.push({ ...item, mediaUrl: copied.url || item.mediaUrl, thumbnailUrl });
  }
  return { ...profile, photoUrl, suggestions };
}

async function uniqueSlug(userId: string, handle: string, email: string): Promise<string> {
  let slug = slugify(handle || email.split("@")[0] || "creator");
  if (!isValidSlug(slug)) slug = `creator-${userId.slice(0, 6)}`;
  if (await slugAvailable(slug)) return slug;
  const base = slug.slice(0, 32);
  for (let i = 2; i < 40; i += 1) {
    const candidate = `${base}-${i}`;
    if (isValidSlug(candidate) && (await slugAvailable(candidate))) return candidate;
  }
  return `creator-${userId.replace(/-/g, "").slice(0, 8)}`;
}

export async function claimDraft(userId: string, email: string, text: string) {
  const existing = await getOwnerProfile(userId);
  if (existing && !needsImport(existing)) return existing;
  if (existing && !text.trim()) return existing;

  const lookup = text.trim() ? await lookupLinks(text) : null;
  const handle = lookup && !("error" in lookup) ? lookup.handle : "";
  const slug = existing?.slug || (await uniqueSlug(userId, handle, email));
  const draft = emptyProfile({
    ...(existing || {}),
    id: existing?.id || crypto.randomUUID(),
    userId,
    slug,
    displayName: existing?.displayName || (lookup && !("error" in lookup) ? lookup.displayName || prettyHandle(handle) : ""),
    handle: existing?.handle || (handle ? `@${handle}` : undefined),
    intro: existing?.intro || (lookup && !("error" in lookup) ? lookup.intro : undefined),
    bio: existing?.bio || (lookup && !("error" in lookup) ? lookup.intro : undefined),
    photoUrl: existing?.photoUrl || (lookup && !("error" in lookup) ? lookup.avatarUrl : undefined),
    contactEmail: existing?.contactEmail || email,
    socials:
      existing?.socials?.length
        ? existing.socials
        : lookup && !("error" in lookup)
          ? lookup.links.map((link) => ({ platform: link.platform, url: link.url, handle: link.handle }))
          : linksFromPaste(text),
    metrics: existing?.metrics?.length ? existing.metrics : lookup && !("error" in lookup) ? metricsFromLookup(lookup) : [],
    suggestions: existing?.suggestions?.length ? existing.suggestions : lookup && !("error" in lookup) ? lookup.suggestions : [],
    showcaseDone: Boolean(existing?.showcaseDone),
    status: existing?.status || "draft",
  });
  const cleaned = ownMediaOnly(draft);
  const portrait = await choosePortrait(cleaned.photoUrl, cleaned.suggestions || []);
  const drafted = await draftFromPublic({ ...cleaned, photoUrl: portrait || cleaned.photoUrl });
  const stored = await copyProfileMedia(userId, drafted);
  try {
    return await saveOwnerProfile(userId, stored);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already taken/i.test(message) || existing) throw err;
    return saveOwnerProfile(userId, { ...stored, slug: `creator-${userId.replace(/-/g, "").slice(0, 8)}` });
  }
}
