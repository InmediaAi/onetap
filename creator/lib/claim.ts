import "server-only";
import { lookupLinks, metricsFromLookup } from "./fetchers";
import { isValidSlug, slugify } from "./format";
import { getOwnerProfile, saveOwnerProfile } from "./store";
import { linksFromPaste } from "./links";
import { emptyProfile } from "./types";

export async function claimDraft(userId: string, email: string, text: string) {
  const existing = await getOwnerProfile(userId);
  if (existing) return existing;
  const lookup = text.trim() ? await lookupLinks(text) : null;
  const handle = lookup && !("error" in lookup) ? lookup.handle : "";
  let slug = slugify(handle || email.split("@")[0] || "creator");
  if (!isValidSlug(slug)) slug = `creator-${userId.slice(0, 6)}`;
  const profile = emptyProfile({
    id: crypto.randomUUID(),
    userId,
    slug,
    displayName: lookup && !("error" in lookup) ? lookup.displayName || handle : "",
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
  return saveOwnerProfile(userId, profile);
}
