const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function rateLimit(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export function confirmUrl(origin: string, tokenHash: string, type: string, next: string): string {
  const url = new URL("/auth/confirm", origin);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", type);
  url.searchParams.set("next", next);
  return url.toString();
}

export function mailFrom(): string {
  return process.env.RESEND_FROM?.trim() || process.env.RESEND_FROM_EMAIL?.trim() || "OneTap Atelier <hello@onetapatelier.com>";
}

export function mailReplyTo(): string {
  const from = mailFrom();
  const match = from.match(/<([^>]+)>/);
  return match?.[1] || from;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function confirmEmail(confirmHref: string): { subject: string; html: string; text: string } {
  const subject = "Confirm your email to finish your creator page";
  const href = escapeHtml(confirmHref);
  const text = `Confirm your email to finish your creator page.\n\nOpen this link:\n${confirmHref}\n\nIf you did not create a OneTap Atelier page, you can ignore this email. We never ask for your Instagram password.`;
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#ffffff;color:#141414;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;">
      <tr>
        <td align="center" style="padding:40px 20px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;">
            <tr>
              <td style="font-family:Georgia,'Times New Roman',serif;font-size:12px;letter-spacing:0.22em;text-transform:uppercase;padding-bottom:28px;border-bottom:1px solid #e6e6e6;">OneTap Atelier</td>
            </tr>
            <tr>
              <td style="font-family:Georgia,'Times New Roman',serif;font-size:36px;line-height:1.1;padding:32px 0 12px;">Confirm your email</td>
            </tr>
            <tr>
              <td style="font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#5c5854;padding-bottom:28px;">Open this link to finish your creator page. It signs you in on this site.</td>
            </tr>
            <tr>
              <td style="padding-bottom:28px;">
                <a href="${href}" style="display:inline-block;background:#141414;color:#ffffff;text-decoration:none;font-family:Georgia,'Times New Roman',serif;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;padding:16px 22px;">Confirm email</a>
              </td>
            </tr>
            <tr>
              <td style="font-family:Georgia,'Times New Roman',serif;font-size:13px;line-height:1.6;color:#5c5854;">If the button does not open, paste this address into your browser:<br />${href}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  return { subject, html, text };
}

export function recoveryEmail(confirmHref: string): { subject: string; html: string; text: string } {
  const subject = "Reset your OneTap Atelier password";
  const text = `Reset your password.\n\nOpen this link:\n${confirmHref}\n\nIf you did not ask for this, you can ignore this email.`;
  const html = confirmEmail(confirmHref).html
    .replace("Confirm your email", "Reset your password")
    .replace("Open this link to finish your creator page. It signs you in on this site.", "Open this link to choose a new password.")
    .replace("Confirm email", "Reset password");
  return { subject, html, text };
}

export async function sendAuthEmail(
  to: string,
  message: { subject: string; html: string; text: string },
  idempotencyKey?: string,
): Promise<void> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new Error("Email is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "idempotency-key": (idempotencyKey || `${to}:${message.subject}`).slice(0, 256),
    },
    body: JSON.stringify({
      from: mailFrom(),
      reply_to: mailReplyTo(),
      to: [to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail || "Could not send the email.");
  }
}

export type GenerateLinkInput = {
  type: "signup" | "magiclink" | "recovery";
  email: string;
  password?: string;
  options?: { redirectTo?: string; data?: Record<string, string> };
};

export type GenerateLinkResult = {
  data: { properties?: { hashed_token?: string | null } | null };
  error: { message?: string } | null;
};

export type AuthAdmin = {
  auth: {
    admin: {
      generateLink(input: GenerateLinkInput): Promise<GenerateLinkResult>;
    };
  };
};

export type AuthMessage = { subject: string; html: string; text: string };

export function hashedToken(result: GenerateLinkResult): string {
  return result.data.properties?.hashed_token?.trim() || "";
}

export function alreadyRegistered(message: string): boolean {
  return /already|registered|exists/i.test(message);
}

export async function issueSignupEmail(opts: {
  admin: AuthAdmin;
  email: string;
  password: string;
  origin: string;
  pendingImport?: string;
  send: (to: string, message: AuthMessage, idempotencyKey: string) => Promise<void>;
}): Promise<{ ok: true } | { ok: false; reason: "exists" | "failed" | "send" }> {
  const generated = await opts.admin.auth.admin.generateLink({
    type: "signup",
    email: opts.email,
    password: opts.password,
    options: {
      redirectTo: `${opts.origin}/auth/confirm`,
      data: opts.pendingImport ? { pending_import: opts.pendingImport.slice(0, 500) } : undefined,
    },
  });
  const token = hashedToken(generated);
  if (generated.error || !token) {
    return { ok: false, reason: alreadyRegistered(generated.error?.message || "") ? "exists" : "failed" };
  }
  try {
    await opts.send(
      opts.email,
      confirmEmail(confirmUrl(opts.origin, token, "signup", "/onboarding")),
      `creator-signup/${token}`,
    );
  } catch {
    return { ok: false, reason: "send" };
  }
  return { ok: true };
}

export async function issueConfirmEmail(opts: {
  admin: AuthAdmin;
  email: string;
  origin: string;
  send: (to: string, message: AuthMessage, idempotencyKey: string) => Promise<void>;
}): Promise<void> {
  const generated = await opts.admin.auth.admin.generateLink({
    type: "magiclink",
    email: opts.email,
    options: { redirectTo: `${opts.origin}/auth/confirm` },
  });
  const token = hashedToken(generated);
  if (generated.error || !token) return;
  await opts.send(
    opts.email,
    confirmEmail(confirmUrl(opts.origin, token, "magiclink", "/onboarding")),
    `creator-confirm/${token}`,
  );
}

export async function issueRecoveryEmail(opts: {
  admin: AuthAdmin;
  email: string;
  origin: string;
  send: (to: string, message: AuthMessage, idempotencyKey: string) => Promise<void>;
}): Promise<void> {
  const generated = await opts.admin.auth.admin.generateLink({
    type: "recovery",
    email: opts.email,
    options: { redirectTo: `${opts.origin}/auth/confirm` },
  });
  const token = hashedToken(generated);
  if (generated.error || !token) return;
  await opts.send(
    opts.email,
    recoveryEmail(confirmUrl(opts.origin, token, "recovery", "/reset-password")),
    `creator-recovery/${token}`,
  );
}
