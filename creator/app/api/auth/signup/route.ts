import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { claimDraft } from "@/lib/claim";
import { encodeLocalSession, LOCAL_COOKIE, localPreviewEnabled } from "@/lib/auth";
import { localCreateUser } from "@/lib/local-store";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { authCallbackUrl, requestOrigin } from "@/lib/redirect";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string; text?: string } | null;
  const email = body?.email?.trim().toLowerCase() || "";
  const password = body?.password || "";
  const text = body?.text || "";
  if (!email || password.length < 8) {
    return NextResponse.json({ error: "Enter an email and a password of at least 8 characters." }, { status: 400 });
  }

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
    const origin = requestOrigin(req);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: authCallbackUrl(origin, "/onboarding"),
        data: text ? { pending_import: text.slice(0, 500) } : undefined,
      },
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (data.user?.id && data.session) {
      try {
        await claimDraft(data.user.id, email, text);
      } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : "Could not create the draft." }, { status: 400 });
      }
    }
    const res = NextResponse.json({
      next: data.session ? "/onboarding" : null,
      needsConfirmation: !data.session,
      message: data.session ? undefined : "Check your email to confirm the account. The link returns to this creator site.",
    });
    for (const { name, value, options } of pending) res.cookies.set(name, value, sessionCookieOptions(options));
    if (text) {
      res.cookies.set("cp_claim_links", text.slice(0, 500), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 });
    }
    return res;
  }

  if (!localPreviewEnabled()) {
    return NextResponse.json({ error: "Sign-up is not configured." }, { status: 503 });
  }
  try {
    const user = await localCreateUser(email, password);
    await claimDraft(user.id, email, text);
    const res = NextResponse.json({ next: "/onboarding" });
    res.cookies.set(LOCAL_COOKIE, encodeLocalSession({ id: user.id, email }), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not sign up." }, { status: 400 });
  }
}
