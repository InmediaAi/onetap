import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { sessionCookieOptions } from "@/lib/supabase/cookie";
import { getOwnerProfile } from "@/lib/store";
import { requestOrigin, safeNextPath } from "@/lib/redirect";

const OTP_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = requestOrigin(req);
  const tokenHash = url.searchParams.get("token_hash") || "";
  const otpType = url.searchParams.get("type") || "";
  const nextParam = safeNextPath(url.searchParams.get("next"), otpType === "recovery" ? "/reset-password" : "/onboarding");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const fail = () => NextResponse.redirect(new URL("/?auth=login&confirm=failed", origin));

  if (!tokenHash || !OTP_TYPES.has(otpType) || !supabaseUrl || !anon) return fail();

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

  const verified = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType as EmailOtpType });
  if (verified.error || !verified.data.user?.id) {
    console.error("auth confirm failed", verified.error?.message || "no user");
    return fail();
  }

  let next = nextParam;
  if (otpType === "recovery") {
    next = "/reset-password";
  } else {
    const profile = await getOwnerProfile(verified.data.user.id);
    if (profile && (profile.showcaseDone || profile.status === "published")) next = `/${profile.slug}?edit=1`;
    else next = "/onboarding";
  }

  const redirect = NextResponse.redirect(new URL(next, origin));
  for (const { name, value, options } of pending) {
    redirect.cookies.set(name, value, sessionCookieOptions(options));
  }
  return redirect;
}
