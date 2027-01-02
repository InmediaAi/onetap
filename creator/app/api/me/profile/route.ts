import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { isValidSlug } from "@/lib/format";
import { getOwnerProfile, saveOwnerDraft } from "@/lib/store";
import { sanitizeLinks } from "@/lib/links";
import type { CreatorProfile } from "@/lib/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const profile = await getOwnerProfile(user.id);
  return NextResponse.json({ profile });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { profile?: CreatorProfile } | null;
  if (!body?.profile) return NextResponse.json({ error: "Missing profile." }, { status: 400 });
  if (!isValidSlug(body.profile.slug)) {
    return NextResponse.json({ error: "Use a short profile address with letters, numbers, and hyphens." }, { status: 400 });
  }
  const metrics = (body.profile.metrics || []).map((metric) => ({
    ...metric,
    source: metric.source === "verified_connected_account" ? "self_reported" : metric.source,
  }));
  try {
    const saved = await saveOwnerDraft(user.id, {
      ...body.profile,
      metrics,
      socials: sanitizeLinks(body.profile.socials),
      userId: user.id,
    });
    return NextResponse.json({ profile: saved });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not save." }, { status: 400 });
  }
}
