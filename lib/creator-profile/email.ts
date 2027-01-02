import "server-only";
import { isEmailConfigured } from "@/lib/external/email";

/**
 * Enquiry notification. Off unless CREATOR_PROFILE_ENQUIRY_EMAIL=1.
 * Never throws; a failed email must not lose the saved enquiry.
 */
export async function notifyCreatorOfEnquiry(opts: {
  to?: string | null;
  brandName: string;
  creatorName: string;
}): Promise<void> {
  if (process.env.CREATOR_PROFILE_ENQUIRY_EMAIL !== "1") return;
  if (!isEmailConfigured() || !opts.to) return;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: `New brand enquiry from ${opts.brandName}`,
        text: `${opts.brandName} sent an enquiry through your Creator Profile. Open your dashboard to read it.`,
      }),
    });
  } catch (err) {
    console.warn("[creator-profile] enquiry email failed (non-blocking)", err);
  }
}
