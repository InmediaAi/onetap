"use client";

import { useEffect, useMemo, useState } from "react";
import { brandReadiness } from "@/lib/readiness";
import type { CreatorProfile, Suggestion } from "@/lib/types";

export default function EditorClient() {
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [share, setShare] = useState<{ url: string; qr: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const pending = sessionStorage.getItem("cp_claim_links") || "";
    void (async () => {
      const me = await fetch("/api/me/profile");
      if (me.status === 401) {
        window.location.href = "/login";
        return;
      }
      const data = await me.json();
      if (data.profile) {
        setProfile(data.profile);
        return;
      }
      const claimed = await fetch("/api/me/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pending }),
      });
      sessionStorage.removeItem("cp_claim_links");
      const created = await claimed.json();
      if (!claimed.ok) setError(created.error || "Could not open the editor.");
      else setProfile(created.profile);
    })();
  }, []);

  const readiness = useMemo(() => (profile ? brandReadiness(profile) : null), [profile]);

  function patch(partial: Partial<CreatorProfile>) {
    setProfile((current) => (current ? { ...current, ...partial } : current));
  }

  async function save() {
    if (!profile) return;
    setError("");
    const res = await fetch("/api/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not save.");
    else {
      setProfile(data.profile);
      setSaved("Saved");
      setTimeout(() => setSaved(""), 1200);
    }
  }

  async function publish() {
    await save();
    const res = await fetch("/api/me/publish", { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not publish.");
    else {
      setProfile(data.profile);
      setShare({ url: data.url, qr: data.qr });
    }
  }

  async function upload(file: File, kind: "avatar" | "portfolio") {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Upload failed.");
      return;
    }
    if (!profile) return;
    if (kind === "avatar") patch({ photoUrl: data.url });
    else if (data.mediaType === "video") {
      patch({ videos: [...profile.videos, { id: crypto.randomUUID(), mediaType: "video", mediaUrl: data.url, tags: [] }] });
    } else {
      patch({ photos: [...profile.photos, { id: crypto.randomUUID(), mediaType: "image", mediaUrl: data.url, tags: [] }] });
    }
  }

  function acceptSuggestion(item: Suggestion) {
    if (!profile) return;
    const mediaUrl = item.thumbnailUrl || item.mediaUrl || item.permalink || "";
    if (!mediaUrl) return;
    patch({
      photos: [
        ...profile.photos,
        { id: crypto.randomUUID(), mediaType: "image", mediaUrl, caption: item.caption, tags: ["suggestion"] },
      ],
      suggestions: (profile.suggestions || []).filter((suggestion) => suggestion.id !== item.id),
    });
  }

  if (!profile) {
    return (
      <main className="wrap" style={{ padding: "48px 20px" }}>
        <p className="source">{error || "Opening the editor"}</p>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ padding: "28px 20px 80px" }}>
      <p className="micro">Editor</p>
      <h1>Finish your profile</h1>
      <p className="micro">Brand Readiness</p>
      <p className="score">{readiness?.score ?? 0}<span style={{ fontSize: 22 }}> / 100</span></p>
      <p className="source">Brand Readiness is a guide, not a guarantee.</p>
      <ul className="checklist">
        {readiness?.items.map((item) => (
          <li key={item.id}>
            <span>
              {item.done ? "Done" : "To do"} · {item.label}
              <br />
              <span className="source">{item.hint}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="editor-grid">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="micro" htmlFor="name">Name</label>
          <input id="name" value={profile.displayName} onChange={(e) => patch({ displayName: e.target.value })} />
          <label className="micro" htmlFor="location">Location</label>
          <input id="location" value={profile.location || ""} onChange={(e) => patch({ location: e.target.value })} placeholder="Add your location" />
          <label className="micro" htmlFor="intro">Intro</label>
          <textarea id="intro" rows={4} value={profile.intro || ""} onChange={(e) => patch({ intro: e.target.value, bio: e.target.value })} />
          <label className="micro" htmlFor="email">Contact email</label>
          <input id="email" type="email" value={profile.contactEmail || ""} onChange={(e) => patch({ contactEmail: e.target.value })} />
          <label className="micro" htmlFor="slug">Profile address</label>
          <input id="slug" value={profile.slug} onChange={(e) => patch({ slug: e.target.value })} />
          <label className="micro" htmlFor="turnaround">Turnaround</label>
          <input id="turnaround" value={profile.turnaround || ""} onChange={(e) => patch({ turnaround: e.target.value })} />
          <label className="micro" htmlFor="stat">Follower count, self-reported if you type it</label>
          <input
            id="stat"
            placeholder="Add your follower count — shown as self-reported"
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (!value) return;
              patch({
                metrics: [
                  ...profile.metrics.filter((metric) => metric.key !== "followers"),
                  {
                    platform: "instagram",
                    key: "followers",
                    label: "Followers",
                    value,
                    source: "self_reported",
                    asOf: new Date().toISOString().slice(0, 10),
                  },
                ],
              });
            }}
          />
          {profile.metrics.map((metric) => (
            <p className="source" key={`${metric.key}-${metric.label}`}>
              {metric.label}: {metric.value} · {metric.sourceNote || (metric.source === "self_reported" ? "Self-reported by creator" : "Publicly available information")}
              {metric.asOf ? `, ${metric.asOf}` : ""}
            </p>
          ))}
          <label className="micro" htmlFor="service">Service</label>
          <input
            id="service"
            value={profile.services[0]?.name || ""}
            onChange={(e) =>
              patch({
                services: [
                  {
                    id: profile.services[0]?.id || crypto.randomUUID(),
                    name: e.target.value,
                    startingPrice: profile.services[0]?.startingPrice ?? null,
                    currency: "USD",
                    rateVisibility: profile.services[0]?.rateVisibility || "on_request",
                    featured: true,
                  },
                  ...profile.services.slice(1),
                ],
              })
            }
          />
          <label className="micro" htmlFor="rate">Starting rate in USD</label>
          <input
            id="rate"
            type="number"
            min={0}
            value={profile.services[0]?.startingPrice ?? ""}
            onChange={(e) =>
              patch({
                services: [
                  {
                    id: profile.services[0]?.id || crypto.randomUUID(),
                    name: profile.services[0]?.name || "Collaboration",
                    startingPrice: e.target.value ? Number(e.target.value) : null,
                    currency: "USD",
                    rateVisibility: e.target.value ? "show_price" : "on_request",
                    featured: true,
                  },
                  ...profile.services.slice(1),
                ],
              })
            }
          />
          <label className="micro" htmlFor="brands">Past brands, separated by commas</label>
          <input id="brands" value={profile.brands.join(", ")} onChange={(e) => patch({ brands: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />

          <p className="micro">Portfolio suggestions</p>
          <p className="source">Recent public posts appear here when Instagram Graph API returns them. Accept a post to add it to the portfolio.</p>
          <div className="rail">
            {(profile.suggestions || []).map((item) => (
              <figure key={item.id}>
                {item.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnailUrl} alt="" />
                ) : null}
                <figcaption className="source">{item.caption}</figcaption>
                <button className="btn-ghost" type="button" onClick={() => acceptSuggestion(item)}>
                  Accept
                </button>
              </figure>
            ))}
          </div>

          <label className="micro" htmlFor="photo">Profile photo</label>
          <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], "avatar")} />
          <label className="micro" htmlFor="media">Photos or videos</label>
          <input id="media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], "portfolio")} />

          <p className="source">Connect Instagram is coming soon. No Instagram password is asked.</p>
          <div className="field-error">{error}</div>
          <div className="actions">
            <button className="btn-ghost" type="submit">Save {saved}</button>
            <button className="btn" type="button" onClick={() => void publish()}>Publish</button>
          </div>
        </form>

        <aside className="preview-frame">
          <p className="micro">Live preview</p>
          {profile.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="draft-avatar" src={profile.photoUrl} alt="" />
          ) : null}
          <h2 style={{ fontSize: 36 }}>{profile.displayName || "Your name"}</h2>
          <p className="source">{profile.intro}</p>
          {profile.turnaround ? <p className="source">{profile.turnaround}</p> : null}
          {profile.services[0]?.name ? (
            <p>
              {profile.services[0].name}
              {profile.services[0].startingPrice ? ` · from $${profile.services[0].startingPrice}` : " · Rates on request"}
            </p>
          ) : null}
          <div className="rail">
            {[...profile.photos, ...profile.videos].slice(0, 6).map((item) => (
              <div className="tile" key={item.id}>
                {item.mediaType === "video" ? (
                  <video src={item.mediaUrl} muted playsInline poster={item.posterUrl} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.mediaUrl} alt="" />
                )}
              </div>
            ))}
          </div>
        </aside>
      </div>

      {share ? (
        <section className="section">
          <p className="micro">Published</p>
          <h2>Your profile is ready</h2>
          <p>{share.url}</p>
          <div className="actions">
            <button
              className="btn"
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(share.url);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
            <a className="btn-ghost" href={`/${profile.slug}`}>Open profile</a>
            <a className="btn-ghost" href="/dashboard">Dashboard</a>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={share.qr} alt="QR code for the profile URL" width={180} height={180} />
          <p className="source">Put this link first in your bio.</p>
        </section>
      ) : null}
    </main>
  );
}
