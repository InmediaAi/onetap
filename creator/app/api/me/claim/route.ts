import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { claimDraft } from "@/lib/claim";
import { createServerSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

function pendingImport(cookieValue: string, metadata: unknown): string {
  if (cookieValue.trim()) return cookieValue;
  if (metadata && typeof metadata === "object" && "pending_import" in metadata) {
    const value = (metadata as { pending_import?: unknown }).pending_import;
    if (typeof value === "string") return value;
  }
  return "";
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const store = await cookies();
  let metadata: unknown;
  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    metadata = data.user?.user_metadata;
  }
  const text = body?.text || pendingImport(store.get("cp_claim_links")?.value || "", metadata);
  try {
    const profile = await claimDraft(user.id, user.email, text);
    const res = NextResponse.json({ profile });
    res.cookies.set("cp_claim_links", "", { httpOnly: true, path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not claim the draft." }, { status: 400 });
  }
}
