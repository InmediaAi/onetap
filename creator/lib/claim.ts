import "server-only";
import { lookupLinks, metricsFromLookup } from "./fetchers";
import { isValidSlug, slugify } from "./format";
import { getOwnerProfile, saveOwnerProfile, slugAvailable } from "./store";
import { linksFromPaste } from "./links";
import { emptyProfile } from "./types";
import { draftFromPublic } from "./draft-copy";
import { choosePortrait } from "./portrait";
import { ownMediaOnly } from "./media-guard";

function prettyHandle(handle: string): string {
  return handle
    .replace(/[._]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

export async function claimDraft(userId: string, email: string, text: string) {
  const existing = await getOwnerProfile(userId);
  if (existing) return existing;
  const lookup = text.trim() ? await lookupLinks(text) : null;
  const handle = lookup && !("error" in lookup) ? lookup.handle : "";
  let slug = slugify(handle || email.split("@")[0] || "creator");
  if (!isValidSlug(slug)) slug = `creator-${userId.slice(0, 6)}`;
  if (!(await slugAvailable(slug))) {
    const base = slug.slice(0, 32);
    for (let i = 2; i < 40; i += 1) {
      const candidate = `${base}-${i}`;
      if (isValidSlug(candidate) && (await slugAvailable(candidate))) {
        slug = candidate;
        break;
      }
    }
  }
  const draft = emptyProfile({
    id: crypto.randomUUID(),
    userId,
    slug,
    displayName: lookup && !("error" in lookup) ? lookup.displayName || prettyHandle(handle) : "",
    handle: handle ? `@${handle}` : undefined,
    intro: lookup && !("error" in lookup) ? lookup.intro : undefined,
    bio: lookup && !("error" in lookup) ? lookup.intro : undefined,
    photoUrl: lookup && !("error" in lookup) ? lookup.avatarUrl : undefined,
    contactEmail: email,
    socials:
      lookup && !("error" in lookup)
        ? lookup.links.map((link) => ({ platform: link.platform, url: link.url, handle: link.handle }))
        : linksFromPaste(text),
    metrics: lookup && !("error" in lookup) ? metricsFromLookup(lookup) : [],
    suggestions: lookup && !("error" in lookup) ? lookup.suggestions : [],
    showcaseDone: false,
  });
  const cleaned = ownMediaOnly(draft);
  const portrait = await choosePortrait(cleaned.photoUrl, cleaned.suggestions || []);
  const profile = await draftFromPublic({ ...cleaned, photoUrl: portrait || cleaned.photoUrl });
  try {
    return await saveOwnerProfile(userId, profile);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already taken/i.test(message)) throw err;
    const retry = { ...profile, slug: `creator-${userId.replace(/-/g, "").slice(0, 8)}` };
    return saveOwnerProfile(userId, retry);
  }
}
