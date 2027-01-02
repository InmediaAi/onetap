import { NextResponse } from "next/server";
import { getTextProvider } from "@/lib/ai";
import { getOwnerContext } from "@/lib/creator-profile/store";
import { dbLogAi, creatorSchemaReady } from "@/lib/creator-profile/db";
import type { CreatorProfile } from "@/lib/creator-profile/types";

export const runtime = "nodejs";

const SYSTEM = `You write short, brand-facing creator introductions for OneTap Atelier.
Rules:
- Use only the facts provided. Never invent follower counts, engagement, brand names, results, locations or experience.
- Do not mention follower count unless provided, and never present it as the main measure of quality.
- Tone: warm, confident, premium, editorial. No hype words.
- Write in English, 40 to 80 words.
- Do not include contact details, prices or links.
- Return JSON only: {"headline": string, "intro": string, "missing_info": string[]}`;

function extractJson(text: string): { headline?: string; intro?: string } {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON");
  return JSON.parse(text.slice(start, end + 1)) as { headline?: string; intro?: string };
}

export async function POST(req: Request) {
  const ctx = await getOwnerContext();
  if (!ctx) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const profile = (await req.json().catch(() => null)) as CreatorProfile | null;
  if (!profile) return NextResponse.json({ error: "Profile required" }, { status: 400 });

  try {
    const provider = getTextProvider();
    const result = await provider.complete({
      system: SYSTEM,
      prompt: `Name: ${profile.displayName}
Niches: ${profile.niches.join(", ")}
Location: ${profile.location ?? ""}
Headline: ${profile.headline ?? ""}
Intro: ${profile.intro ?? ""}
Services: ${profile.services.map((s) => s.name).join(", ")}
Capabilities: ${profile.ugcCapabilities.join(", ")}
Brands (only if the creator added them): ${profile.brands.join(", ")}`,
    });
    const parsed = extractJson(result.text);
    if (!ctx.demo && (await creatorSchemaReady())) {
      await dbLogAi(ctx.userId, "profile_writer", result.provider, result.model, "succeeded");
    }
    return NextResponse.json({
      headline: parsed.headline ?? "",
      intro: parsed.intro ?? "",
      draft: true,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI assist is unavailable." },
      { status: 503 },
    );
  }
}
