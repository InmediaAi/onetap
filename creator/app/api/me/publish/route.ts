import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getSessionUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { getOwnerProfile, saveOwnerProfile } from "@/lib/store";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const profile = await getOwnerProfile(user.id);
  if (!profile) return NextResponse.json({ error: "No profile yet." }, { status: 404 });
  const saved = await saveOwnerProfile(user.id, {
    ...profile,
    status: "published",
    publishedAt: new Date().toISOString(),
  });
  const url = `${siteUrl()}/${saved.slug}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 240 });
  return NextResponse.json({ profile: saved, url, qr });
}
