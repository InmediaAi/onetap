import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getSessionUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { publishOwnerProfile } from "@/lib/store";
import { shareUrl } from "@/lib/format";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  try {
    const saved = await publishOwnerProfile(user.id);
    const url = shareUrl(saved.slug, "share");
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 240 });
    return NextResponse.json({ profile: saved, url, qr, liveUrl: `${siteUrl()}/${saved.slug}` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not publish." }, { status: 400 });
  }
}
