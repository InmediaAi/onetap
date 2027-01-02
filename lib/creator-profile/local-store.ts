import "server-only";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { CreatorProfile, Enquiry } from "./types";
import { emptyProfile } from "./types";
import { STORM_PROFILE } from "./fixtures";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "creator-profiles.json");

interface LocalDb {
  profiles: Record<string, CreatorProfile>;
  enquiries: Record<string, Enquiry[]>;
  views: Record<string, number>;
}

async function load(): Promise<LocalDb> {
  try {
    const raw = await readFile(FILE, "utf8");
    return JSON.parse(raw) as LocalDb;
  } catch {
    return { profiles: {}, enquiries: {}, views: {} };
  }
}

async function save(db: LocalDb): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(db, null, 2));
}

export async function localGetByUser(userId: string): Promise<CreatorProfile | null> {
  const db = await load();
  return db.profiles[userId] ?? null;
}

export async function localGetBySlug(slug: string): Promise<CreatorProfile | null> {
  const db = await load();
  return Object.values(db.profiles).find((p) => p.slug === slug) ?? null;
}

export async function localEnsure(userId: string, seed?: Partial<CreatorProfile>): Promise<CreatorProfile> {
  const db = await load();
  if (db.profiles[userId]) return db.profiles[userId];
  const profile = emptyProfile({
    id: `local-${userId}`,
    userId,
    displayName: seed?.displayName ?? "",
    slug: seed?.slug ?? "",
    ...seed,
  });
  db.profiles[userId] = profile;
  await save(db);
  return profile;
}

export async function localSave(userId: string, profile: CreatorProfile): Promise<CreatorProfile> {
  const db = await load();
  const next = { ...profile, userId, updatedAt: new Date().toISOString() };
  db.profiles[userId] = next;
  await save(db);
  return next;
}

export async function localAddEnquiry(slug: string, enquiry: Enquiry): Promise<boolean> {
  const db = await load();
  const profile =
    Object.values(db.profiles).find((p) => p.slug === slug && p.status === "published") ??
    (slug === "storm" || slug === "giovana-schmitz" ? { slug } : null);
  if (!profile) return false;
  db.enquiries[slug] = [enquiry, ...(db.enquiries[slug] ?? [])];
  await save(db);
  return true;
}

export async function localListEnquiries(userId: string): Promise<Enquiry[]> {
  const db = await load();
  const profile = db.profiles[userId];
  if (!profile?.slug) return [];
  return db.enquiries[profile.slug] ?? [];
}

export async function localBumpView(slug: string): Promise<void> {
  const db = await load();
  db.views[slug] = (db.views[slug] ?? 0) + 1;
  await save(db);
}

export async function localViewCount(slug: string): Promise<number> {
  const db = await load();
  return db.views[slug] ?? 0;
}

export function demoEditorSeed(): CreatorProfile {
  return { ...STORM_PROFILE, id: "local-demo", userId: "local-demo", isDemo: true };
}
