import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { createServerSupabase, isSupabaseConfigured } from "./supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  local?: boolean;
}

const LOCAL_COOKIE = "cp_local_session";

function localSecret(): string {
  return process.env.CREATOR_LOCAL_SECRET || "onetap-creator-local-preview";
}

export function localPreviewEnabled(): boolean {
  if (isSupabaseConfigured()) return false;
  if (process.env.VERCEL_ENV === "production") return false;
  return true;
}

function sign(value: string): string {
  return createHmac("sha256", localSecret()).update(value).digest("hex");
}

export function encodeLocalSession(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify({ id: user.id, email: user.email })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeLocalSession(raw?: string | null): SessionUser | null {
  if (!raw) return null;
  const [payload, mac] = raw.split(".");
  if (!payload || !mac) return null;
  const expected = sign(payload);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { id?: string; email?: string };
    if (!parsed.id || !parsed.email) return null;
    return { id: parsed.id, email: parsed.email, local: true };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (isSupabaseConfigured()) {
    const sb = await createServerSupabase();
    if (!sb) return null;
    const { data } = await sb.auth.getUser();
    if (!data.user?.id) return null;
    return { id: data.user.id, email: data.user.email || "" };
  }
  if (!localPreviewEnabled()) return null;
  const store = await cookies();
  return decodeLocalSession(store.get(LOCAL_COOKIE)?.value);
}

export { LOCAL_COOKIE };
