"use client";

import { useState } from "react";

export default function EnquiryForm({
  slug,
  firstName,
  source,
}: {
  slug: string;
  firstName: string;
  source?: string;
}) {
  const [status, setStatus] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("busy");
    setError(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/creator-profile/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        brandName: form.get("brandName"),
        workEmail: form.get("workEmail"),
        campaignType: form.get("campaignType"),
        budgetRange: form.get("budgetRange"),
        message: form.get("message"),
        website: form.get("website"),
        source,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Something went wrong and your enquiry wasn't sent. Please try again.");
      setStatus("err");
      return;
    }
    setStatus("ok");
  }

  if (status === "ok") {
    return (
      <div>
        <h3>Thank you, your enquiry has been sent.</h3>
        <p>
          {firstName} will receive your details. This is an enquiry, not a confirmed booking.
        </p>
      </div>
    );
  }

  return (
    <form className="cp-form" onSubmit={onSubmit}>
      <p>
        <strong>Send a brief.</strong>{" "}
        {`Tell ${firstName} what you need. Sending a brief doesn't confirm a booking.`}
      </p>
      <label className="cp-hp">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label>
        Brand name
        <input name="brandName" required placeholder="Your brand or company" />
      </label>
      <label>
        Work email
        <input name="workEmail" type="email" required placeholder="name@brand.com" />
      </label>
      <label>
        Campaign type
        <select name="campaignType" required defaultValue="">
          <option value="" disabled>
            Choose one
          </option>
          <option value="ugc">UGC content</option>
          <option value="sponsored">Sponsored post</option>
          <option value="ambassador">Ambassador / long-term</option>
          <option value="gifting">Gifting</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>
        Budget (USD)
        <select name="budgetRange" required defaultValue="">
          <option value="" disabled>
            Choose one
          </option>
          <option value="under_250">Under $250</option>
          <option value="250_499">$250–$499</option>
          <option value="500_999">$500–$999</option>
          <option value="1000_2499">$1,000–$2,499</option>
          <option value="2500_plus">$2,500 or more</option>
          <option value="not_sure">Not sure yet</option>
          <option value="prefer_to_discuss">Prefer to discuss</option>
        </select>
      </label>
      <label>
        Your brief
        <textarea
          name="message"
          required
          maxLength={4000}
          placeholder={`Which product is this for, and what would you like ${firstName} to make?`}
        />
      </label>
      {error ? <p>{error}</p> : null}
      <button className="cp-btn" type="submit" disabled={status === "busy"}>
        {status === "busy" ? "Sending…" : "Send enquiry"}
      </button>
      <p className="cp-note">Direct contact with the creator. No fees or commission.</p>
    </form>
  );
}
