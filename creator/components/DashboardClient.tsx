"use client";

import { useEffect, useState } from "react";
import { labelBudget, labelCampaign } from "@/lib/format";
import type { CreatorProfile, Enquiry } from "@/lib/types";

export default function DashboardClient() {
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [views, setViews] = useState(0);
  const [url, setUrl] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void fetch("/api/me/dashboard").then(async (res) => {
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (res.status === 404) {
        window.location.href = "/editor";
        return;
      }
      const data = await res.json();
      setProfile(data.profile);
      setViews(data.views || 0);
      setUrl(data.url || "");
      setEnquiries(data.enquiries || []);
    });
  }, []);

  async function mark(id: string, status: Enquiry["status"]) {
    await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setEnquiries((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
  }

  if (!profile) return <main className="wrap" style={{ padding: 48 }}>Loading dashboard</main>;

  return (
    <main className="wrap" style={{ padding: "28px 20px 80px" }}>
      <p className="micro">My profile</p>
      <h1>Dashboard</h1>
      <p>{url}</p>
      <p>
        Profile views: <strong>{views}</strong>
      </p>
      <p className="source">Views count public opens of your published page.</p>
      <div className="actions">
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <a className="btn-ghost" href={`/${profile.slug}?edit=1`}>Edit profile</a>
        <a className="btn-ghost" href={`/${profile.slug}/media-kit`}>Media kit</a>
        <a className="btn-ghost" href={`/${profile.slug}`}>Open public page</a>
      </div>

      <section className="section">
        <p className="micro">Enquiries</p>
        <h2>Inbox</h2>
        {enquiries.length === 0 ? <p className="source">No briefs yet.</p> : null}
        {enquiries.map((item) => (
          <article key={item.id} style={{ borderTop: "1px solid #e6e6e6", padding: "12px 0" }}>
            <strong>{item.brandName}</strong>
            <p>{item.message}</p>
            <p className="source">
              {item.workEmail}
              {item.campaignType ? ` · ${labelCampaign(item.campaignType)}` : ""}
              {item.budgetRange ? ` · ${labelBudget(item.budgetRange)}` : ""}
              {` · ${item.status}`}
            </p>
            <div className="actions">
              <button className="btn-ghost" type="button" onClick={() => void mark(item.id, "read")}>Mark read</button>
              <button className="btn-ghost" type="button" onClick={() => void mark(item.id, "replied")}>Mark replied</button>
            </div>
          </article>
        ))}
      </section>

      <section className="pro">
        <p className="micro">Coming soon</p>
        <h2>$9/month or $79/year</h2>
        <p>Pitch opens, views by source, and reply templates are not live. No payment is taken.</p>
        <p className="source">Illustrative example only: 3 pitch opens. Not your real traffic.</p>
      </section>
    </main>
  );
}
