import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getSessionUser } from "@/lib/auth";
import { requestOrigin } from "@/lib/origin";
import { publishOwnerProfile } from "@/lib/store";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  try {
    const saved = await publishOwnerProfile(user.id);
    const origin = requestOrigin(req);
    const url = `${origin}/${saved.slug}?src=share`;
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 240 });
    return NextResponse.json({ profile: saved, url, qr, liveUrl: `${origin}/${saved.slug}` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not publish." }, { status: 400 });
  }
}
