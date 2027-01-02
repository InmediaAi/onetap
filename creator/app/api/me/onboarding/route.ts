import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ownMediaOnly } from "@/lib/media-guard";
import { getOwnerProfile } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const profile = await getOwnerProfile(user.id);
  return NextResponse.json({
    ready: Boolean(profile),
    profile: profile ? ownMediaOnly(profile) : null,
  });
}
