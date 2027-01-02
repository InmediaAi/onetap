import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { claimDraft } from "@/lib/claim";
import { getOwnerProfile } from "@/lib/store";
import { requestOrigin, safeNextPath } from "@/lib/redirect";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = requestOrigin(req);
  const code = url.searchParams.get("code");
  const popup = url.searchParams.get("popup") === "1";
  let next = safeNextPath(url.searchParams.get("next"), "/onboarding");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (code && supabaseUrl && anon) {
    const store = await cookies();
    const pending: { name: string; value: string; options: CookieOptions }[] = [];
    const supabase = createServerClient(supabaseUrl, anon, {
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
      const profile = await getOwnerProfile(data.user.id);
      if (profile && !profile.showcaseDone) next = "/onboarding";
      else if (profile?.slug && next === "/onboarding") next = `/${profile.slug}?edit=1`;
    }
    const dest = popup ? `/auth/complete?next=${encodeURIComponent(next)}` : next;
    const redirect = NextResponse.redirect(new URL(dest, origin));
    for (const { name, value, options } of pending) {
      redirect.cookies.set(name, value, sessionCookieOptions(options));
    }
    redirect.cookies.set("cp_claim_links", "", { httpOnly: true, path: "/", maxAge: 0 });
    return redirect;
  }

  return NextResponse.redirect(new URL(next, origin));
}
