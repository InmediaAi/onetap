import { NextResponse } from "next/server";
import { getOwnerProfile, saveOwnerProfile } from "@/lib/creator-profile/store";
import type { CreatorProfile } from "@/lib/creator-profile/types";
import { isValidSlug } from "@/lib/creator-profile/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const profile = await getOwnerProfile();
  if (!profile) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  return NextResponse.json(profile);
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as CreatorProfile | null;
  if (!body) return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
  if (body.slug && !isValidSlug(body.slug)) {
    return NextResponse.json({ error: "That link isn't available." }, { status: 400 });
  }
  try {
    const saved = await saveOwnerProfile(body);
    if (!saved) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    return NextResponse.json(saved);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save" },
      { status: 500 },
    );
  }
}
