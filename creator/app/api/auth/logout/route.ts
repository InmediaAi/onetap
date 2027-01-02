import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { LOCAL_COOKIE } from "@/lib/auth";

export async function POST() {
  const sb = await createServerSupabase();
  if (sb) await sb.auth.signOut();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LOCAL_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
