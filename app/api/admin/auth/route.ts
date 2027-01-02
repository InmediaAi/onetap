import { NextResponse } from "next/server";
import {
  getAdminAuthState,
  isAdminEnabled,
  isAdminPasswordFallbackEnabled,
  requireAdmin,
} from "@/lib/admin/auth";
import { enforceRateLimit, LIMITS } from "@/lib/security/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Current admin session / gate mode for the /admin UI. */
export async function GET(req: Request) {
  if (!isAdminEnabled()) {
    return NextResponse.json(
      { error: "Admin is not configured. Set ADMIN_EMAILS.", mode: "disabled" },
      { status: 503 },
    );
  }
  if (await requireAdmin(req)) {
    const state = await getAdminAuthState();
    return NextResponse.json({
      ok: true,
      mode: state.ok ? state.mode : "password-fallback",
      email: state.ok ? state.email : undefined,
    });
  }
  const state = await getAdminAuthState();
  if (state.ok) {
    return NextResponse.json({ ok: true, mode: state.mode, email: state.email });
  }
  if (state.mode === "password-fallback") {
    return NextResponse.json(
      { ok: false, mode: "password-fallback" },
      { status: 401 },
    );
  }
  if (state.mode === "allowlist" && state.signedIn) {
    return NextResponse.json(
      { ok: false, mode: "allowlist", error: "This account is not on the admin allowlist." },
      { status: 403 },
    );
  }
  return NextResponse.json(
    { ok: false, mode: state.mode, error: "Sign in required" },
    { status: 401 },
  );
}

/**
 * Temporary password fallback check. Body: { password }.
 * Ignored once ADMIN_EMAILS is set.
 */
export async function POST(req: Request) {
  if (!isAdminEnabled()) {
    return NextResponse.json(
      { error: "Admin is not configured. Set ADMIN_EMAILS." },
      { status: 503 },
    );
  }
  const limited = await enforceRateLimit(req, LIMITS.adminAuth);
  if (limited) return limited;

  if (!isAdminPasswordFallbackEnabled()) {
    const allowed = await requireAdmin(req);
    if (allowed) return NextResponse.json({ ok: true, mode: "allowlist" });
    return NextResponse.json(
      { error: "Admin access requires a signed-in allowlisted account." },
      { status: 401 },
    );
  }

  try {
    const { password } = await req.json();
    const headers = new Headers(req.headers);
    if (typeof password === "string") headers.set("x-admin-password", password);
    const probe = new Request(req.url, { headers });
    if (!(await requireAdmin(probe))) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "password-fallback" });
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
