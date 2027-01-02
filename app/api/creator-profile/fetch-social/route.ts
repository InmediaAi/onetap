import { NextResponse } from "next/server";
import { getOwnerContext } from "@/lib/creator-profile/store";
import { fetchPublicSocial } from "@/lib/creator-profile/fetchers";
import type { SocialPlatform } from "@/lib/creator-profile/types";

export const runtime = "nodejs";

const PLATFORMS = new Set(["instagram", "tiktok", "youtube", "x", "threads", "other"]);

export async function POST(req: Request) {
  const ctx = await getOwnerContext();
  if (!ctx) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { platform?: string; url?: string };
  if (!body.platform || !PLATFORMS.has(body.platform) || !body.url) {
    return NextResponse.json({ error: "Platform and URL are required." }, { status: 400 });
  }
  const result = await fetchPublicSocial(body.platform as SocialPlatform, body.url);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
