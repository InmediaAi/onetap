import { NextResponse } from "next/server";
import { addEnquiry, setEnquiryStatus } from "@/lib/store";
import { getSessionUser } from "@/lib/auth";

const hits = new Map<string, number[]>();

function limited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((time) => now - time < 60_000);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body) return NextResponse.json({ error: "Missing brief." }, { status: 400 });
  if (body.company) return NextResponse.json({ ok: true });
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (limited(ip)) return NextResponse.json({ error: "Please wait a moment and try again." }, { status: 429 });
  const brandName = (body.brandName || "").trim();
  const workEmail = (body.workEmail || "").trim();
  const message = (body.message || "").trim();
  if (!body.slug || brandName.length < 1 || !workEmail.includes("@") || message.length < 1) {
    return NextResponse.json({ error: "Add a brand name, work email, and a short brief." }, { status: 400 });
  }
  try {
    await addEnquiry(body.slug, {
      brandName,
      contactName: body.contactName,
      workEmail,
      campaignType: body.campaignType,
      budgetRange: body.budgetRange,
      message,
      source: body.source,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not send the brief." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { id?: string; status?: "new" | "read" | "replied" | "archived" } | null;
  if (!body?.id || !body.status) return NextResponse.json({ error: "Missing enquiry." }, { status: 400 });
  await setEnquiryStatus(user.id, body.id, body.status);
  return NextResponse.json({ ok: true });
}
