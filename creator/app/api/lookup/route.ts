import { NextResponse } from "next/server";
import { lookupLinks, stripSecrets } from "@/lib/fetchers";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const text = body?.text?.trim() || "";
  if (!text) return NextResponse.json({ error: "Paste a profile link." }, { status: 400 });
  const result = await lookupLinks(text);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  try {
    return NextResponse.json(stripSecrets(result));
  } catch {
    return NextResponse.json({ error: "Lookup failed." }, { status: 500 });
  }
}
