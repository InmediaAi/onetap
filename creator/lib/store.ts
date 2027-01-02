import "server-only";
import { demoFixturesEnabled } from "./format";
import { getDemoProfile } from "./fixtures";
import {
  dbGetOwner,
  dbGetPublic,
  dbInsertEnquiry,
  dbListEnquiries,
  dbListPublic,
  dbPublishOwner,
  dbSaveOwner,
  dbSlugStatus,
  dbSlugTaken,
  dbRecordView,
  dbRedirect,
  dbSaveDraft,
  dbSchemaReady,
  dbUpdateEnquiry,
  dbViewCount,
} from "./db";
import {
  localGetOwner,
  localGetPublic,
  localInsertEnquiry,
  localListEnquiries,
  localListPublic,
  localRecordView,
  localRedirect,
  localSave,
  localUpdateEnquiry,
  localViewCount,
} from "./local-store";
import { isSupabaseConfigured } from "./supabase/server";
import {
  DEMO_SLUGS,
  EXAMPLE_CREATORS,
  MIN_LIVE_CREATORS,
  landingExamplesAllowed,
  nicheLabel,
  type LandingCreator,
} from "./landing";
import type { CreatorProfile, Enquiry } from "./types";
import { ownMediaOnly } from "./media-guard";
import { withStoredFlags } from "./profile-flags";

async function useDatabase(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  return dbSchemaReady();
}

export async function profileIsPrivate(slug: string): Promise<boolean> {
  if (await useDatabase()) return (await dbSlugStatus(slug)) === "unpublished";
  const { localSlugStatus } = await import("./local-store");
  return (await localSlugStatus(slug)) === "unpublished";
}

export async function getPublicProfile(slug: string): Promise<{ profile: CreatorProfile | null; redirectTo?: string }> {
  if (await useDatabase()) {
    const redirectTo = await dbRedirect(slug);
    if (redirectTo) return { profile: null, redirectTo };
    const profile = await dbGetPublic(slug);
    if (profile) return { profile: ownMediaOnly(profile) };
  } else {
    const redirectTo = await localRedirect(slug);
    if (redirectTo) return { profile: null, redirectTo };
    const profile = await localGetPublic(slug);
    if (profile) return { profile: ownMediaOnly(profile) };
  }
  if (demoFixturesEnabled()) {
    const demo = getDemoProfile(slug);
    if (demo) return { profile: demo };
  }
  return { profile: null };
}

export async function getLandingCreators(): Promise<{
  creators: LandingCreator[];
  mode: "live" | "examples" | "hidden";
}> {
  const published = (await useDatabase())
    ? await dbListPublic(24)
    : (await localListPublic(24)).map((profile) => ({
        slug: profile.slug,
        displayName: profile.displayName,
        photoUrl: profile.photoUrl,
        location: profile.location,
        niches: profile.niches,
        isDemo: Boolean(profile.isDemo),
      }));

  const live = published
    .filter((row) => row.slug && !row.isDemo && !DEMO_SLUGS.has(row.slug))
    .map((row) => ({
      slug: row.slug,
      name: row.displayName || row.slug,
      niche: nicheLabel(row.niches),
      city: row.location || "",
      photoUrl: row.photoUrl,
    }));

  if (live.length >= MIN_LIVE_CREATORS) {
    return { creators: live.slice(0, 12), mode: "live" };
  }
  if (landingExamplesAllowed()) {
    return { creators: EXAMPLE_CREATORS, mode: "examples" };
  }
  return { creators: [], mode: "hidden" };
}

export async function slugAvailable(slug: string): Promise<boolean> {
  if (await useDatabase()) return !(await dbSlugTaken(slug));
  const { localSlugTaken } = await import("./local-store");
  return !(await localSlugTaken(slug));
}

export async function getOwnerProfile(userId: string): Promise<CreatorProfile | null> {
  const profile = (await useDatabase()) ? await dbGetOwner(userId) : await localGetOwner(userId);
  return profile ? ownMediaOnly(profile) : null;
}

export async function saveOwnerProfile(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const owned = ownMediaOnly({ ...profile, userId });
  const next = withStoredFlags(owned);
  if (await useDatabase()) return dbSaveOwner(userId, next);
  return localSave(next);
}

export async function saveOwnerDraft(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const next = withStoredFlags({ ...profile, userId, hasUnpublishedChanges: true });
  if (await useDatabase()) return dbSaveDraft(userId, next);
  const current = await localGetOwner(userId);
  return localSave({
    ...next,
    status: current?.status || next.status,
    publishedAt: current?.publishedAt ?? next.publishedAt,
  });
}

export async function unpublishOwnerProfile(userId: string): Promise<CreatorProfile> {
  const profile = await getOwnerProfile(userId);
  if (!profile) throw new Error("No profile yet.");
  const next = { ...profile, status: "unpublished" as const, hasUnpublishedChanges: false };
  if (await useDatabase()) return dbSaveOwner(userId, withStoredFlags(next));
  return localSave(next);
}

export async function publishOwnerProfile(userId: string): Promise<CreatorProfile> {
  if (await useDatabase()) return dbPublishOwner(userId);
  const profile = await localGetOwner(userId);
  if (!profile) throw new Error("No profile yet.");
  return localSave({
    ...profile,
    status: "published",
    publishedAt: new Date().toISOString(),
    hasUnpublishedChanges: false,
    showcaseDone: true,
  });
}

export async function addEnquiry(slug: string, enquiry: Omit<Enquiry, "id" | "status" | "createdAt">) {
  if (await useDatabase()) {
    await dbInsertEnquiry(slug, enquiry);
    return;
  }
  const found = await getPublicProfile(slug);
  if (!found.profile) throw new Error("That profile is not accepting briefs.");
  await localInsertEnquiry(found.profile.id, {
    ...enquiry,
    id: crypto.randomUUID(),
    status: "new",
    createdAt: new Date().toISOString(),
  });
}

export async function listEnquiries(userId: string): Promise<Enquiry[]> {
  if (await useDatabase()) return dbListEnquiries(userId);
  const profile = await localGetOwner(userId);
  if (!profile) return [];
  return localListEnquiries(profile.id);
}

export async function setEnquiryStatus(userId: string, id: string, status: Enquiry["status"]) {
  if (await useDatabase()) return dbUpdateEnquiry(userId, id, status);
  const profile = await localGetOwner(userId);
  if (!profile) return;
  await localUpdateEnquiry(profile.id, id, status);
}

export async function recordView(slug: string, source?: string) {
  if (await useDatabase()) return dbRecordView(slug, source);
  await localRecordView(slug, source);
}

export async function viewCount(userId: string, slug: string): Promise<number> {
  if (await useDatabase()) return dbViewCount(userId);
  return localViewCount(slug);
}
