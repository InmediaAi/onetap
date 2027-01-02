import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAuthAdmin, resendConfigured } from "@/lib/supabase/admin";
import { clientIp, issueRecoveryEmail, rateLimit, sendAuthEmail, validEmail, type AuthAdmin } from "@/lib/auth-mail";
import { authCallbackUrl, requestOrigin } from "@/lib/redirect";

const GENERIC = "If that email has an account, we sent a reset link.";
const SEND_FAILED = "We couldn't send the email just now. Please try again in a few minutes.";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  const email = body?.email?.trim().toLowerCase() || "";
  if (!validEmail(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  if (!rateLimit(`recover:${clientIp(req)}`) || !rateLimit(`recover:${email}`)) {
    return NextResponse.json({ error: SEND_FAILED }, { status: 429 });
  }

  const origin = requestOrigin(req);
  if (resendConfigured()) {
    const admin = createAuthAdmin();
    if (admin) {
      try {
        await issueRecoveryEmail({ admin: admin as unknown as AuthAdmin, email, origin, send: sendAuthEmail });
      } catch (err) {
        console.error("recovery email failed", err instanceof Error ? err.message : "send failed");
      }
    }
    return NextResponse.json({ message: GENERIC });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anon) {
    const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authCallbackUrl(origin, "/reset-password"),
    });
  }
  return NextResponse.json({ message: GENERIC });
}
