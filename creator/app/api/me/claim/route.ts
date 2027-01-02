import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { claimDraft } from "@/lib/claim";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  try {
    const profile = await claimDraft(user.id, user.email, body?.text || "");
    return NextResponse.json({ profile });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not claim the draft." }, { status: 400 });
  }
}
