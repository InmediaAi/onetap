import "server-only";
import { getSessionUser, isAuthConfigured } from "@/lib/supabase/ssr-server";
import type { CreatorProfile, Enquiry } from "./types";
import { demoFixturesEnabled } from "./format";
import { getDemoProfile } from "./fixtures";
import {
  creatorSchemaReady,
  dbEnsureOwner,
  dbGetOwner,
  dbGetPublic,
  dbInsertEnquiry,
  dbListEnquiries,
  dbRecordView,
  dbRedirect,
  dbSaveOwner,
  dbViewCount,
} from "./db";
import {
  demoEditorSeed,
  localAddEnquiry,
  localBumpView,
  localEnsure,
  localGetBySlug,
  localGetByUser,
  localListEnquiries,
  localSave,
  localViewCount,
} from "./local-store";

export async function getPublicProfile(slug: string): Promise<CreatorProfile | null> {
  if (await creatorSchemaReady()) {
    const live = await dbGetPublic(slug);
    if (live) return live;
    const redirected = await dbRedirect(slug);
    if (redirected) return dbGetPublic(redirected);
  }
  const local = await localGetBySlug(slug);
  if (local?.status === "published") return local;
  if (demoFixturesEnabled()) return getDemoProfile(slug);
  return null;
}

export async function getPublicRedirect(slug: string): Promise<string | null> {
  if (await creatorSchemaReady()) return dbRedirect(slug);
  return null;
}

export async function recordPublicView(slug: string, source?: string): Promise<void> {
  if (await creatorSchemaReady()) {
    await dbRecordView(slug, source);
    return;
  }
  await localBumpView(slug);
}

export async function saveEnquiry(
  slug: string,
  enquiry: Omit<Enquiry, "id" | "status" | "createdAt">,
): Promise<boolean> {
  const profile = await getPublicProfile(slug);
  if (!profile) return false;
  if (await creatorSchemaReady()) {
    const ok = await dbInsertEnquiry(slug, enquiry);
    if (ok) return true;
  }
  const row: Enquiry = {
    ...enquiry,
    id: `enq-${Date.now()}`,
    status: "new",
    createdAt: new Date().toISOString(),
  };
  return localAddEnquiry(slug, row);
}

export async function getOwnerContext(): Promise<{
  userId: string;
  email?: string | null;
  name?: string | null;
  demo: boolean;
} | null> {
  const user = await getSessionUser();
  if (user) {
    return {
      userId: user.id,
      email: user.email,
      name: (user.user_metadata?.full_name as string | undefined) ?? null,
      demo: false,
    };
  }
  if (!isAuthConfigured() || demoFixturesEnabled()) {
    return { userId: "local-demo", email: null, name: "Storm", demo: true };
  }
  return null;
}

export async function getOwnerProfile(): Promise<CreatorProfile | null> {
  const ctx = await getOwnerContext();
  if (!ctx) return null;
  if (!ctx.demo && (await creatorSchemaReady())) {
    return dbEnsureOwner(ctx.userId, { name: ctx.name, email: ctx.email });
  }
  const existing = await localGetByUser(ctx.userId);
  if (existing) return existing;
  if (ctx.demo) return localSave(ctx.userId, demoEditorSeed());
  return localEnsure(ctx.userId, { displayName: ctx.name ?? "", contactEmail: ctx.email ?? "" });
}

export async function saveOwnerProfile(profile: CreatorProfile): Promise<CreatorProfile | null> {
  const ctx = await getOwnerContext();
  if (!ctx) return null;
  if (!ctx.demo && (await creatorSchemaReady())) {
    return dbSaveOwner(ctx.userId, profile);
  }
  return localSave(ctx.userId, profile);
}

export async function listOwnerEnquiries(): Promise<Enquiry[]> {
  const ctx = await getOwnerContext();
  if (!ctx) return [];
  if (!ctx.demo && (await creatorSchemaReady())) return dbListEnquiries(ctx.userId);
  return localListEnquiries(ctx.userId);
}

export async function ownerViewCount(): Promise<number> {
  const ctx = await getOwnerContext();
  if (!ctx) return 0;
  const profile = await getOwnerProfile();
  if (!profile?.slug) return 0;
  if (!ctx.demo && (await creatorSchemaReady())) return dbViewCount(ctx.userId);
  return localViewCount(profile.slug);
}

export async function ownerCanPreview(slug: string): Promise<boolean> {
  const owner = await dbGetOwner((await getOwnerContext())?.userId ?? "");
  return Boolean(owner && owner.slug === slug);
}
