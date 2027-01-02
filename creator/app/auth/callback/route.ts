import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { claimDraft } from "@/lib/claim";

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const redirect = NextResponse.redirect(new URL(next, origin));

  if (code && url && anon) {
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
    await supabase.auth.exchangeCodeForSession(code);
    const { data } = await supabase.auth.getUser();
    const links = store.get("cp_claim_links")?.value || "";
    if (data.user?.id) {
      try {
        await claimDraft(data.user.id, data.user.email || "", links);
      } catch (err) {
        console.error("claim after auth callback failed", err instanceof Error ? err.message : "claim failed");
      }
    }
    for (const { name, value, options } of pending) {
      redirect.cookies.set(name, value, sessionCookieOptions(options));
    }
    redirect.cookies.set("cp_claim_links", "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return redirect;
}
