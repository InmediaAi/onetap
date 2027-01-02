import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { encodeLocalSession, LOCAL_COOKIE, localPreviewEnabled } from "@/lib/auth";
import { localFindUser } from "@/lib/local-store";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { claimDraft, needsImport } from "@/lib/claim";
import { getOwnerProfile } from "@/lib/store";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email?.trim().toLowerCase() || "";
  const password = body?.password || "";
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anon) {
    const store = await cookies();
    const pending: { name: string; value: string; options: CookieOptions }[] = [];
    const supabase = createServerClient(url, anon, {
      cookieOptions: sessionCookieOptions(),
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          list.forEach((item) => pending.push(item));
        },
      },
    });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const metadata = data.user?.user_metadata?.pending_import;
    const links = store.get("cp_claim_links")?.value || (typeof metadata === "string" ? metadata : "");
    let profile = data.user?.id ? await getOwnerProfile(data.user.id) : null;
    if (data.user?.id && needsImport(profile)) {
      try {
        profile = await claimDraft(data.user.id, email, links);
      } catch (err) {
        console.error("claim after login failed", err instanceof Error ? err.message : "claim failed");
      }
    }
    const next = !profile ? "/onboarding" : profile.showcaseDone || profile.status === "published" ? `/${profile.slug}?edit=1` : "/onboarding";
    const res = NextResponse.json({ next });
    for (const { name, value, options } of pending) res.cookies.set(name, value, sessionCookieOptions(options));
    return res;
  }

  if (!localPreviewEnabled()) return NextResponse.json({ error: "Login is not configured." }, { status: 503 });
  const user = await localFindUser(email);
  if (!user || user.password !== password) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 400 });
  }
  const profile = await getOwnerProfile(user.id);
  const next = !profile || (!profile.showcaseDone && profile.status !== "published") ? "/onboarding" : `/${profile.slug}?edit=1`;
  const res = NextResponse.json({ next });
  res.cookies.set(LOCAL_COOKIE, encodeLocalSession({ id: user.id, email: user.email }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
