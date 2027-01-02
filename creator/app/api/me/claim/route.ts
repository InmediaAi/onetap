import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { claimDraft } from "@/lib/claim";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const store = await cookies();
  const text = body?.text || store.get("cp_claim_links")?.value || "";
  try {
    const profile = await claimDraft(user.id, user.email, text);
    const res = NextResponse.json({ profile });
    res.cookies.set("cp_claim_links", "", { httpOnly: true, path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not claim the draft." }, { status: 400 });
  }
}
