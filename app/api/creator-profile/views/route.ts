import { NextResponse } from "next/server";
import { recordPublicView } from "@/lib/creator-profile/store";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { slug?: string; source?: string };
  if (!body.slug) return NextResponse.json({ ok: false }, { status: 400 });
  await recordPublicView(body.slug, body.source);
  return NextResponse.json({ ok: true });
}
