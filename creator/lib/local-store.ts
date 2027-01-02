import "server-only";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { emptyProfile, type CreatorProfile, type Enquiry } from "./types";

interface LocalUser {
  id: string;
  email: string;
  password: string;
}

interface StoreFile {
  users: LocalUser[];
  profiles: CreatorProfile[];
  enquiries: (Enquiry & { profileId: string })[];
  views: { slug: string; source?: string; at: string }[];
  redirects: Record<string, string>;
}

const FILE = path.join(process.cwd(), ".data", "store.json");

async function load(): Promise<StoreFile> {
  try {
    const raw = await readFile(FILE, "utf8");
    return JSON.parse(raw) as StoreFile;
  } catch {
    return { users: [], profiles: [], enquiries: [], views: [], redirects: {} };
  }
}

async function save(data: StoreFile) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(data, null, 2));
}

export async function localFindUser(email: string): Promise<LocalUser | null> {
  const data = await load();
  return data.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function localCreateUser(email: string, password: string): Promise<LocalUser> {
  const data = await load();
  if (data.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("An account with that email already exists. Log in instead.");
  }
  const user = { id: crypto.randomUUID(), email, password };
  data.users.push(user);
  await save(data);
  return user;
}

export async function localGetOwner(userId: string): Promise<CreatorProfile | null> {
  const data = await load();
  return data.profiles.find((profile) => profile.userId === userId) ?? null;
}

export async function localSlugStatus(slug: string): Promise<string | null> {
  const data = await load();
  return data.profiles.find((profile) => profile.slug === slug)?.status || null;
}

export async function localGetPublic(slug: string): Promise<CreatorProfile | null> {
  const data = await load();
  const current = data.redirects[slug] || slug;
  const profile = data.profiles.find((item) => item.slug === current && item.status === "published");
  return profile ?? null;
}

export async function localListPublic(limit = 12): Promise<CreatorProfile[]> {
  const data = await load();
  return data.profiles
    .filter((profile) => profile.status === "published")
    .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")))
    .slice(0, limit);
}

export async function localRedirect(slug: string): Promise<string | null> {
  const data = await load();
  const next = data.redirects[slug];
  return next && next !== slug ? next : null;
}

export async function localSave(profile: CreatorProfile): Promise<CreatorProfile> {
  const data = await load();
  const index = data.profiles.findIndex((item) => item.id === profile.id || (profile.userId && item.userId === profile.userId));
  const previous = index >= 0 ? data.profiles[index] : null;
  if (previous && previous.slug && previous.slug !== profile.slug) {
    data.redirects[previous.slug] = profile.slug;
  }
  const taken = data.profiles.some((item) => item.slug === profile.slug && item.id !== profile.id);
  if (taken) throw new Error("That profile address is already taken.");
  const next = emptyProfile({ ...profile, updatedAt: new Date().toISOString() });
  if (index >= 0) data.profiles[index] = next;
  else data.profiles.push(next);
  await save(data);
  return next;
}

export async function localInsertEnquiry(profileId: string, enquiry: Enquiry) {
  const data = await load();
  data.enquiries.unshift({ ...enquiry, profileId });
  await save(data);
}

export async function localListEnquiries(profileId: string): Promise<Enquiry[]> {
  const data = await load();
  return data.enquiries.filter((item) => item.profileId === profileId);
}

export async function localUpdateEnquiry(profileId: string, id: string, status: Enquiry["status"]) {
  const data = await load();
  const item = data.enquiries.find((enquiry) => enquiry.profileId === profileId && enquiry.id === id);
  if (item) item.status = status;
  await save(data);
}

export async function localRecordView(slug: string, source?: string) {
  const data = await load();
  data.views.push({ slug, source, at: new Date().toISOString() });
  await save(data);
}

export async function localViewCount(slug: string): Promise<number> {
  const data = await load();
  return data.views.filter((view) => view.slug === slug).length;
}

export async function localSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
  const data = await load();
  return data.profiles.some((profile) => profile.slug === slug && profile.id !== exceptId) || Boolean(data.redirects[slug]);
}
