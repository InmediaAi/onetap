import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { requestOrigin } from "@/lib/origin";
import { getOwnerProfile, listEnquiries, viewCount } from "@/lib/store";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const profile = await getOwnerProfile(user.id);
  if (!profile) return NextResponse.json({ error: "No profile yet." }, { status: 404 });
  const [enquiries, views] = await Promise.all([listEnquiries(user.id), viewCount(user.id, profile.slug)]);
  return NextResponse.json({
    profile,
    views,
    enquiries,
    url: `${requestOrigin(req)}/${profile.slug}`,
  });
}
