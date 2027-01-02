import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getOwnerProfile } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null, profile: null, next: null });
  const profile = await getOwnerProfile(user.id);
  const next = !profile
    ? "/onboarding"
    : !profile.showcaseDone && profile.status !== "published"
      ? "/onboarding"
      : `/${profile.slug}?edit=1`;
  return NextResponse.json({
    user: { email: user.email },
    profile: profile
      ? { slug: profile.slug, status: profile.status, showcaseDone: Boolean(profile.showcaseDone), displayName: profile.displayName }
      : null,
    next,
  });
}
