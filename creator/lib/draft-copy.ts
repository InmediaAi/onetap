import "server-only";
import type { CreatorProfile, ServiceItem, Suggestion } from "./types";

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function sentences(value: string): string {
  const text = clean(value);
  if (!text) return "";
  return text.length > 280 ? `${text.slice(0, 277).trim()}…` : text;
}

function nicheFrom(bio: string, captions: string[]): string {
  const haystack = `${bio} ${captions.join(" ")}`.toLowerCase();
  const hits = [
    ["fashion", "Fashion"],
    ["beauty", "Beauty"],
    ["skincare", "Skincare"],
    ["fragrance", "Fragrance"],
    ["ugc", "UGC"],
    ["lifestyle", "Lifestyle"],
  ].filter(([needle]) => haystack.includes(needle)).map(([, label]) => label);
  return hits.slice(0, 3).join(" & ");
}

function suggestedDeliverables(): ServiceItem[] {
  return [
    {
      id: crypto.randomUUID(),
      name: "UGC video",
      description: "A short vertical video drafted from the public posts. Edit the details before you publish.",
      format: "9:16 video",
      deliverables: "One edited video",
      usageRights: "Organic use, to be confirmed",
      turnaround: "To be confirmed",
      startingPrice: null,
      currency: "USD",
      rateVisibility: "on_request",
      group: "ugc",
      visible: true,
    },
    {
      id: crypto.randomUUID(),
      name: "Editorial stills",
      description: "A set of still photographs. Edit the count and the usage before you publish.",
      format: "Still photographs",
      deliverables: "Edited stills",
      usageRights: "Organic use, to be confirmed",
      turnaround: "To be confirmed",
      startingPrice: null,
      currency: "USD",
      rateVisibility: "on_request",
      group: "ugc",
      visible: true,
    },
  ];
}

async function openAiDraft(bio: string, captions: string[]): Promise<{ intro?: string; niche?: string } | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "Write a short creator intro and a niche from the public bio and captions only. Do not invent follower counts, engagement, prices, locations, or brand results. If a fact is not in the source, omit it. Return JSON with keys intro and niche.",
          },
          { role: "user", content: JSON.stringify({ bio, captions: captions.slice(0, 12) }) },
        ],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as { intro?: string; niche?: string };
    return {
      intro: parsed.intro ? sentences(parsed.intro) : undefined,
      niche: parsed.niche ? clean(parsed.niche).slice(0, 80) : undefined,
    };
  } catch {
    return null;
  }
}

export async function draftFromPublic(profile: CreatorProfile): Promise<CreatorProfile> {
  const bio = profile.intro || profile.bio || "";
  const captions = (profile.suggestions || []).map((item: Suggestion) => item.caption).filter(Boolean);
  const ai = await openAiDraft(bio, captions);
  const intro = profile.intro || ai?.intro || sentences(bio) || sentences(captions[0] || "");
  const niche = profile.headline || ai?.niche || nicheFrom(bio, captions);
  return {
    ...profile,
    intro: intro || profile.intro,
    bio: intro || profile.bio,
    headline: niche || profile.headline,
    niches: profile.niches.length ? profile.niches : niche ? niche.split(" & ") : [],
    services: profile.services.length ? profile.services : suggestedDeliverables(),
  };
}
