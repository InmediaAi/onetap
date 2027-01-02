"use client";

import { useState } from "react";
import type { CreatorProfile, Enquiry } from "@/lib/creator-profile/types";

function labelCampaign(value: string) {
  const map: Record<string, string> = {
    ugc: "UGC content",
    sponsored: "Sponsored post",
    ambassador: "Ambassador / long-term",
    gifting: "Gifting",
    other: "Other",
  };
  return map[value] ?? value;
}

function labelBudget(value: string) {
  const map: Record<string, string> = {
    under_250: "Under $250",
    "250_499": "$250–$499",
    "500_999": "$500–$999",
    "1000_2499": "$1,000–$2,499",
    "2500_plus": "$2,500 or more",
    not_sure: "Not sure yet",
    prefer_to_discuss: "Prefer to discuss",
  };
  return map[value] ?? value;
}

export default function Dashboard({
  profile,
  enquiries,
  views,
}: {
  profile: CreatorProfile | null;
  enquiries: Enquiry[];
  views: number;
}) {
  const [copied, setCopied] = useState(false);
  const path = profile?.slug ? `/creator/${profile.slug}` : "";
  const url = typeof window !== "undefined" && path ? `${window.location.origin}${path}` : path;

  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <main className="cp cp-dash">
      <p className="cp-kicker">Creator Profile</p>
      <h1 className="cp-name" style={{ fontSize: 48 }}>
        Dashboard
      </h1>
      <p className="cp-intro">
        {profile?.status === "published" ? "Your page is live." : "Your page is not published yet."}
      </p>
      <div className="cp-actions">
        <a className="cp-btn" href="/creator/edit">
          Edit profile
        </a>
        {path ? (
          <a className="cp-btn cp-btn-ghost" href={path}>
            View page
          </a>
        ) : null}
      </div>
      <div className="cp-kpi">
        <div>
          <span className="cp-kicker">Public URL</span>
          <p>{path || "Choose a slug in the editor"}</p>
          {path ? (
            <button type="button" className="cp-btn" onClick={() => void copy()}>
              {copied ? "Copied" : "Copy link"}
            </button>
          ) : null}
        </div>
        <div>
          <span className="cp-kicker">Views</span>
          <strong>{views}</strong>
        </div>
      </div>
      <h2 className="cp-name" style={{ fontSize: 32 }}>
        Enquiries
      </h2>
      {enquiries.length === 0 ? <p className="cp-note">No enquiries yet.</p> : null}
      {enquiries.map((e) => (
        <article key={e.id} className="cp-svc">
          <div className="cp-svc-top">
            <h3>{e.brandName}</h3>
            <span>{e.status}</span>
          </div>
          <p className="cp-note">
            {e.workEmail}
            {e.campaignType ? ` · ${labelCampaign(e.campaignType)}` : ""}
            {e.budgetRange ? ` · ${labelBudget(e.budgetRange)}` : ""}
            {e.source ? ` · ${e.source}` : ""}
          </p>
          <p>{e.message}</p>
        </article>
      ))}
    </main>
  );
}
