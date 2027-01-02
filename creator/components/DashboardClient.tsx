"use client";

import { useEffect, useState } from "react";
import AuthSheet from "@/components/AuthSheet";
import Toast from "@/components/Toast";
import ShareSheet from "@/components/profile/ShareSheet";
import { labelBudget, labelCampaign } from "@/lib/format";
import type { CreatorProfile, Enquiry } from "@/lib/types";
import "@/app/profile.css";

export default function DashboardClient() {
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [views, setViews] = useState(0);
  const [url, setUrl] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "login">("login");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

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

  function note(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1600);
  }

  if (needsAuth) {
    return (
      <>
        <main className="wrap dash">
          <h1>Log in to see your page</h1>
        </main>
        <AuthSheet open mode={authMode} nextPath="/dashboard" onClose={() => { window.location.href = "/"; }} onMode={setAuthMode} />
      </>
    );
  }

  if (loading || !profile) {
    return (
      <main className="wrap dash">
        <p className="source">Opening your page</p>
      </main>
    );
  }

  const publicUrl = typeof window !== "undefined" && profile ? `${window.location.origin}/${profile.slug}` : url;
  const shareUrl = `${publicUrl}${publicUrl.includes("?") ? "&" : "?"}src=share`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: profile?.displayName || "Creator profile", url: shareUrl });
        return;
      } catch {
        /* fall through */
      }
    }
    setShareOpen(true);
  }

  return (
    <main className="wrap dash">
      <Toast message={toast} />
      <section className="dash-card">
        <div className="dash-preview">
          {profile.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.photoUrl} alt="" />
          ) : (
            <div className="dash-avatar" aria-hidden="true">{(profile.displayName || "Y").trim().charAt(0)}</div>
          )}
          <div>
            <h1 style={{ fontSize: 32, marginBottom: 6 }}>{profile.displayName || "Your page"}</h1>
            <p className="dash-url">{publicUrl || "Publish to get a public link."}</p>
            <p className="source">{profile.status === "published" ? "Published" : profile.status === "unpublished" ? "Draft" : "Draft"} · {views} {views === 1 ? "view" : "views"} · {enquiries.length} {enquiries.length === 1 ? "enquiry" : "enquiries"}</p>
          </div>
        </div>
        <a className="btn dash-edit" href={`/${profile.slug}?edit=1`}>Edit profile</a>
        <div className="dash-row">
          <button className="btn-ghost" type="button" onClick={() => void share()}>Share</button>
          <a className="btn-ghost" href={`/${profile.slug}`}>Preview</a>
          <button
            className="btn-ghost"
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(shareUrl);
              note("Link copied");
            }}
          >
            Copy link
          </button>
          {profile.status === "published" ? (
            <button
              className="btn-ghost"
              type="button"
              onClick={async () => {
                if (!window.confirm("Hide your page? Brands with the link will see it as private.")) return;
                const res = await fetch("/api/me/unpublish", { method: "POST" });
                const data = await res.json();
                if (res.ok) setProfile(data.profile);
              }}
            >
              Unpublish
            </button>
          ) : (
            <button
              className="btn-ghost"
              type="button"
              onClick={async () => {
                const res = await fetch("/api/me/publish", { method: "POST" });
                const data = await res.json();
                if (res.ok) setProfile(data.profile);
              }}
            >
              Publish
            </button>
          )}
          <button
            className="btn-ghost"
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/";
            }}
          >
            Log out
          </button>
        </div>
      </section>
      {shareOpen ? <ShareSheet url={shareUrl} title={profile.displayName} onClose={() => setShareOpen(false)} /> : null}

      <section className="dash-card">
        <h2>Inbox</h2>
        {enquiries.length === 0 ? (
          <div className="empty-state">
            <p>No briefs yet.</p>
            <p className="source">When a brand sends one from your page, it lands here.</p>
          </div>
        ) : null}
        {enquiries.map((item) => (
          <article className="enquiry-card" key={item.id}>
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
