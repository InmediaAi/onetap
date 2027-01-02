"use client";

import { useEffect, useState } from "react";
import AuthSheet from "@/components/AuthSheet";
import ShareSheet from "@/components/profile/ShareSheet";
import { labelBudget, labelCampaign } from "@/lib/format";
import type { CreatorProfile, Enquiry } from "@/lib/types";
import "@/app/profile.css";

export default function DashboardClient() {
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [views, setViews] = useState(0);
  const [url, setUrl] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "login">("login");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch("/api/me/dashboard").then(async (res) => {
      if (res.status === 401) {
        setNeedsAuth(true);
        setLoading(false);
        return;
      }
      if (res.status === 404) {
        window.location.href = "/onboarding";
        return;
      }
      const data = await res.json();
      setProfile(data.profile);
      setViews(data.views || 0);
      setUrl(data.url || "");
      setEnquiries(data.enquiries || []);
      setLoading(false);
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

  if (needsAuth) {
    return (
      <>
        <main className="wrap" style={{ padding: 48 }}>
          <p className="micro">Dashboard</p>
          <h1>Log in to see your page</h1>
        </main>
        <AuthSheet open mode={authMode} nextPath="/dashboard" onClose={() => { window.location.href = "/"; }} onMode={setAuthMode} />
      </>
    );
  }

  if (loading || !profile) {
    return (
      <main className="wrap dash" style={{ padding: 48 }}>
        <div className="shimmer" />
        <div className="shimmer" style={{ width: "70%" }} />
        <div className="shimmer" style={{ width: "46%" }} />
      </main>
    );
  }

  const shareUrl = `${url}${url.includes("?") ? "&" : "?"}src=share`;

  return (
    <main className="wrap dash">
      <p className="micro">My profile</p>
      <h1>{profile.displayName || "Your page"}</h1>
      <p className="dash-url">{url || "Publish to get a public link."}</p>
      <p>
        Profile views: <strong>{views}</strong>
      </p>
      <p className="source">Views count public opens of your published page.</p>
      <div className="actions dash-actions">
        <a className="btn" href={`/${profile.slug}?edit=1`}>Edit profile</a>
        <button className="btn-ghost" type="button" onClick={() => setShareOpen(true)}>Share</button>
        <a className="btn-ghost" href={`/${profile.slug}`}>Preview</a>
        <button
          className="btn-ghost"
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      {shareOpen ? <ShareSheet url={shareUrl} title={profile.displayName} onClose={() => setShareOpen(false)} /> : null}

      <section className="section">
        <p className="micro">Enquiries</p>
        <h2>Inbox</h2>
        {enquiries.length === 0 ? <p className="source">No briefs yet. When a brand sends one, it lands here.</p> : null}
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
    </main>
  );
}
