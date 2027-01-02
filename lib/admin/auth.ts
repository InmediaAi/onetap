import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getSessionUser } from "@/lib/supabase/ssr-server";

/**
 * Admin gate: a signed-in Supabase user whose email is listed in ADMIN_EMAILS
 * (comma-separated, case-insensitive).
 *
 * Temporary fallback: when ADMIN_EMAILS is unset, ADMIN_PASSWORD still works
 * via the x-admin-password header so /admin is not locked out during rollout.
 * Once ADMIN_EMAILS is set, the password is ignored. Remove ADMIN_PASSWORD
 * after the allowlist is confirmed.
 */

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) {
    timingSafeEqual(ab, ab);
    return false;
  }
  return timingSafeEqual(ab, bb);
}

export function adminEmailAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminAllowlistConfigured() {
  return adminEmailAllowlist().length > 0;
}

/** Temporary: password fallback is only active while ADMIN_EMAILS is empty. */
export function isAdminPasswordFallbackEnabled() {
  return !isAdminAllowlistConfigured() && Boolean(process.env.ADMIN_PASSWORD);
}

export function isAdminEnabled() {
  return isAdminAllowlistConfigured() || isAdminPasswordFallbackEnabled();
}

function emailIsAllowlisted(email: string | undefined | null) {
  if (!email) return false;
  return adminEmailAllowlist().includes(email.trim().toLowerCase());
}

function checkAdminPassword(password: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  if (typeof password !== "string" || password.length === 0) return false;
  return safeEqual(password, expected);
}

export type AdminAuthState =
  | { ok: true; mode: "allowlist"; email: string }
  | { ok: false; mode: "allowlist"; signedIn: boolean; email: string | null }
  | { ok: false; mode: "password-fallback" }
  | { ok: false; mode: "disabled" };

/** Session snapshot for the /admin gate UI. */
export async function getAdminAuthState(): Promise<AdminAuthState> {
  if (isAdminAllowlistConfigured()) {
    const user = await getSessionUser();
    if (user?.email && emailIsAllowlisted(user.email)) {
      return { ok: true, mode: "allowlist", email: user.email };
    }
    return {
      ok: false,
      mode: "allowlist",
      signedIn: Boolean(user),
      email: user?.email ?? null,
    };
  }
  if (isAdminPasswordFallbackEnabled()) {
    return { ok: false, mode: "password-fallback" };
  }
  return { ok: false, mode: "disabled" };
}

/**
 * True when the request is from an allowlisted signed-in admin, or (temporary)
 * when the password fallback is active and x-admin-password matches.
 */
export async function requireAdmin(req: Request): Promise<boolean> {
  if (isAdminAllowlistConfigured()) {
    const user = await getSessionUser();
    return Boolean(user?.email && emailIsAllowlisted(user.email));
  }
  if (isAdminPasswordFallbackEnabled()) {
    return checkAdminPassword(req.headers.get("x-admin-password"));
  }
  return false;
}
