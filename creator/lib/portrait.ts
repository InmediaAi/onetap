import "server-only";
import sharp from "sharp";
import { isPhotoType } from "./format";
import { looksTextHeavy, rankSuggestions } from "./showcase";
import type { Suggestion } from "./types";

export interface ImageScore {
  width: number;
  height: number;
  sharpness: number;
  portrait: boolean;
}

async function readImage(url: string): Promise<ImageScore | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(6000), redirect: "follow" });
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    const image = sharp(buffer, { failOn: "none" });
    const meta = await image.metadata();
    const stats = await image.stats();
    const width = meta.width || 0;
    const height = meta.height || 0;
    const sharpness = stats.channels.reduce((sum, channel) => sum + channel.stdev, 0) / Math.max(stats.channels.length, 1);
    return { width, height, sharpness, portrait: height >= width * 1.05 };
  } catch {
    return null;
  }
}

async function visionScore(url: string): Promise<number | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Score this photograph from 0 to 10 for a profile hero: clear face, sharpness, lighting, editorial feel. If it is a screenshot, graphic, or text-heavy image, score below 3. Return JSON {score:number, person:boolean, textHeavy:boolean}.",
              },
              { type: "image_url", image_url: { url } },
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as { score?: number; textHeavy?: boolean };
    if (parsed.textHeavy) return 0;
    return typeof parsed.score === "number" ? parsed.score : null;
  } catch {
    return null;
  }
}

export async function choosePortrait(avatarUrl: string | undefined, suggestions: Suggestion[]): Promise<string | undefined> {
  if (avatarUrl) {
    const avatar = await readImage(avatarUrl);
    const vision = await visionScore(avatarUrl);
    const ratio = avatar ? avatar.width / Math.max(avatar.height, 1) : 1;
    const logoLike = Boolean(avatar && (Math.abs(ratio - 1) < 0.08 || ratio > 1.25 || avatar.sharpness < 18));
    const sharpEnough = avatar && avatar.width >= 320 && avatar.height >= 320 && avatar.sharpness >= 18 && !logoLike;
    if (sharpEnough && (vision == null || vision >= 6)) return avatarUrl;
  }
  const photos = rankSuggestions(suggestions.filter((item) => isPhotoType(item.mediaType) && !looksTextHeavy(item)));
  let best: { url: string; score: number } | null = null;
  for (const item of photos.slice(0, 8)) {
    const url = item.mediaUrl || item.thumbnailUrl;
    if (!url) continue;
    const image = await readImage(url);
    if (!image || !image.portrait) continue;
    const vision = await visionScore(url);
    const score = (vision ?? 5) + image.sharpness / 40 + Math.min(image.width, 1200) / 1200;
    if (!best || score > best.score) best = { url, score };
  }
  return best?.url || avatarUrl;
}

export async function refineStillPicks(items: Suggestion[]): Promise<Suggestion[]> {
  const kept: Suggestion[] = [];
  for (const item of items) {
    if (looksTextHeavy(item)) continue;
    const url = item.mediaUrl || item.thumbnailUrl;
    if (!url) continue;
    const vision = await visionScore(url);
    if (vision != null && vision < 3) continue;
    kept.push(item);
    if (kept.length >= 9) break;
  }
  return kept;
}
