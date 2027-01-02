import { NextResponse } from "next/server";
import { recordView } from "@/lib/store";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: string; source?: string } | null;
  if (!body?.slug) return NextResponse.json({ ok: false }, { status: 400 });
  const source = (body.source || "").slice(0, 40);
  await recordView(body.slug, source || undefined);
  return NextResponse.json({ ok: true });
}
