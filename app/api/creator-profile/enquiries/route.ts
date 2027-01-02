import { NextResponse } from "next/server";
import { getPublicProfile, saveEnquiry } from "@/lib/creator-profile/store";
import { notifyCreatorOfEnquiry } from "@/lib/creator-profile/email";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hits = new Map<string, { n: number; t: number }>();

function limited(ip: string): boolean {
  const now = Date.now();
  const row = hits.get(ip);
  if (!row || now - row.t > 10 * 60 * 1000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  row.n += 1;
  return row.n > 8;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) {
    return NextResponse.json({ error: "Please try again shortly." }, { status: 429 });
  }

  const slug = String(body.slug ?? "");
  const brandName = String(body.brandName ?? "").trim().slice(0, 120);
  const workEmail = String(body.workEmail ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 4000);
  if (!slug || !brandName || !EMAIL_RE.test(workEmail) || !message) {
    return NextResponse.json({ error: "Please complete the required fields." }, { status: 400 });
  }

  const profile = await getPublicProfile(slug);
  if (!profile) return NextResponse.json({ error: "This profile isn't available." }, { status: 404 });

  const ok = await saveEnquiry(slug, {
    brandName,
    workEmail,
    message,
    campaignType: String(body.campaignType ?? "").slice(0, 40) || undefined,
    budgetRange: String(body.budgetRange ?? "").slice(0, 40) || undefined,
    source: String(body.source ?? "").slice(0, 40) || undefined,
  });
  if (!ok) return NextResponse.json({ error: "Something went wrong and your enquiry wasn't sent." }, { status: 500 });

  await notifyCreatorOfEnquiry({
    to: profile.contactEmail,
    brandName,
    creatorName: profile.displayName,
  });
  return NextResponse.json({ ok: true });
}
