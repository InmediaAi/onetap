import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { claimDraft, needsImport } from "@/lib/claim";
import { getOwnerProfile } from "@/lib/store";
import { requestOrigin, safeNextPath } from "@/lib/redirect";

const OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

function pendingImport(cookieValue: string, metadata: unknown): string {
  if (cookieValue.trim()) return cookieValue;
  if (metadata && typeof metadata === "object" && "pending_import" in metadata) {
    const value = (metadata as { pending_import?: unknown }).pending_import;
    if (typeof value === "string") return value;
  }
  return "";
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = requestOrigin(req);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type") || "";
  const popup = url.searchParams.get("popup") === "1";
  let next = safeNextPath(url.searchParams.get("next"), "/onboarding");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const fail = () => NextResponse.redirect(new URL("/?auth=login&confirm=failed", origin));

  if ((!code && !tokenHash) || !supabaseUrl || !anon) return fail();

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

  const exchanged = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : OTP_TYPES.has(otpType)
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash || "", type: otpType as EmailOtpType })
      : { data: { user: null }, error: { message: "Unsupported confirmation type." } };

  if (exchanged.error || !exchanged.data.user?.id) {
    console.error("auth callback failed", exchanged.error?.message || "no user");
    return fail();
  }

  const user = exchanged.data.user;
  const links = pendingImport(store.get("cp_claim_links")?.value || "", user.user_metadata);
  let profile = await getOwnerProfile(user.id);
  if (needsImport(profile)) {
    try {
      profile = await claimDraft(user.id, user.email || "", links);
    } catch (err) {
      console.error("claim after auth callback failed", err instanceof Error ? err.message : "claim failed");
    }
  }

  if (otpType === "recovery" || next === "/reset-password") next = "/reset-password";
  else if (profile && (profile.showcaseDone || profile.status === "published")) next = `/${profile.slug}?edit=1`;
  else next = "/onboarding";

  const dest = popup ? `/auth/complete?next=${encodeURIComponent(next)}` : next;
  const redirect = NextResponse.redirect(new URL(dest, origin));
  for (const { name, value, options } of pending) {
    redirect.cookies.set(name, value, sessionCookieOptions(options));
  }
  if (profile && !needsImport(profile)) {
    redirect.cookies.set("cp_claim_links", "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return redirect;
}
