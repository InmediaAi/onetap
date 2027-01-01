"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CreatorProfile,
  Metric,
  PortfolioItem,
  RateVisibility,
  SectionKey,
  ServiceItem,
  SocialPlatform,
} from "@/lib/creator-profile/types";
import { SECTION_KEYS } from "@/lib/creator-profile/types";
import { isValidSlug } from "@/lib/creator-profile/format";
import PublicProfile from "./PublicProfile";

const PLATFORMS: SocialPlatform[] = ["instagram", "tiktok", "youtube", "x"];

function uid() {
  return `id-${Math.random().toString(36).slice(2, 9)}`;
}

export default function Editor({ initial }: { initial: CreatorProfile }) {
  const [profile, setProfile] = useState(initial);
  const [saved, setSaved] = useState("Saved");
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<{ headline: string; intro: string } | null>(null);
  const [fetchNote, setFetchNote] = useState<string | null>(null);
  const skipSave = useRef(true);

  const preview = useMemo(() => ({ ...profile, status: "published" as const }), [profile]);

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const t = setTimeout(() => {
      void persist(profile);
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  async function persist(next: CreatorProfile) {
    setSaved("Saving…");
    const res = await fetch("/api/creator-profile/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    setSaved(res.ok ? "Saved" : "Could not save");
  }

  function patch(p: Partial<CreatorProfile>) {
    setProfile((cur) => ({ ...cur, ...p }));
  }

  async function writeWithAi() {
    setAiNote("Writing a draft…");
    const res = await fetch("/api/creator-profile/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const data = (await res.json()) as { headline?: string; intro?: string; error?: string };
    if (!res.ok) {
      setAiNote(data.error || "AI assist is unavailable. You can still write the intro yourself.");
      return;
    }
    setAiDraft({
      headline: data.headline || profile.headline || "",
      intro: data.intro || profile.intro || "",
    });
    setAiNote("AI draft: please review before saving.");
  }

  async function fetchHandle(platform: SocialPlatform, raw: string) {
    setFetchNote("Checking public info…");
    const res = await fetch("/api/creator-profile/fetch-social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform, url: raw }),
    });
    const data = (await res.json()) as {
      error?: string;
      note?: string;
      handle?: string;
      url?: string;
      displayName?: string;
      metrics?: Metric[];
    };
    if (!res.ok) {
      setFetchNote(data.error || "Could not read that link.");
      return;
    }
    setProfile((cur) => {
      const socials = cur.socials.filter((s) => s.platform !== platform);
      if (data.url) socials.push({ platform, url: data.url, handle: data.handle });
      const metrics = [...cur.metrics];
      for (const m of data.metrics ?? []) {
        const i = metrics.findIndex((x) => x.platform === m.platform && x.key === m.key);
        if (i >= 0) metrics[i] = m;
        else metrics.push(m);
      }
      return {
        ...cur,
        socials,
        metrics,
        displayName: cur.displayName || data.displayName || cur.displayName,
        handle: cur.handle || (data.handle ? `@${data.handle}` : cur.handle),
      };
    });
    setFetchNote(data.note || "Handle saved.");
  }

  async function upload(file: File, kind: "photo" | "video" | "avatar" | "poster") {
    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);
    const res = await fetch("/api/creator-profile/upload", { method: "POST", body });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }

  async function capturePoster(file: File): Promise<string | undefined> {
    if (!file.type.startsWith("video/")) return undefined;
    const url = URL.createObjectURL(file);
    try {
      const video = document.createElement("video");
      video.src = url;
      video.muted = true;
      await video.play().catch(() => undefined);
      await new Promise((r) => setTimeout(r, 400));
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 1280;
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
      if (!blob) return undefined;
      return upload(new File([blob], "poster.jpg", { type: "image/jpeg" }), "poster");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <div className="cp cp-editor">
      <div className="cp-editor-form">
        <p className="cp-kicker">Creator Profile editor</p>
        <h1 className="cp-name" style={{ fontSize: 42 }}>
          Edit
        </h1>
        <p className="cp-note">{saved}</p>
        <p>
          <a href="/creator/dashboard">Dashboard</a>
          {" · "}
          {profile.slug ? <a href={`/creator/${profile.slug}`}>View page</a> : null}
        </p>

        <section className="cp-block">
          <h2>Identity</h2>
          <Field label="Name" value={profile.displayName} onChange={(v) => patch({ displayName: v })} />
          <Field
            label="Slug"
            value={profile.slug}
            onChange={(v) => patch({ slug: v.toLowerCase() })}
          />
          {!isValidSlug(profile.slug) && profile.slug ? (
            <p className="cp-note">Use 3–40 lowercase letters, numbers and hyphens.</p>
          ) : null}
          <Field label="Handle" value={profile.handle ?? ""} onChange={(v) => patch({ handle: v })} />
          <Field label="Location" value={profile.location ?? ""} onChange={(v) => patch({ location: v })} />
          <Field
            label="Niches (comma separated)"
            value={profile.niches.join(", ")}
            onChange={(v) => patch({ niches: v.split(",").map((s) => s.trim()).filter(Boolean) })}
          />
          <Field label="Headline" value={profile.headline ?? ""} onChange={(v) => patch({ headline: v })} />
          <label className="cp-field">
            <span>Intro</span>
            <textarea value={profile.intro ?? ""} onChange={(e) => patch({ intro: e.target.value, bio: e.target.value })} />
          </label>
          <button type="button" className="cp-btn" onClick={() => void writeWithAi()}>
            Write with AI
          </button>
          {aiNote ? <p className="cp-note">{aiNote}</p> : null}
          {aiDraft ? (
            <div className="cp-block">
              <p className="cp-kicker">AI draft</p>
              <p><strong>{aiDraft.headline}</strong></p>
              <p>{aiDraft.intro}</p>
              <button
                type="button"
                className="cp-btn"
                onClick={() => {
                  patch({ headline: aiDraft.headline, intro: aiDraft.intro, bio: aiDraft.intro });
                  setAiDraft(null);
                  setAiNote("Draft applied. Edit anything that does not sound like you.");
                }}
              >
                Use this draft
              </button>{" "}
              <button type="button" className="cp-btn cp-btn-ghost" onClick={() => { setAiDraft(null); setAiNote(null); }}>
                Discard
              </button>
            </div>
          ) : null}
          <label className="cp-field">
            <span>Photo</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const url = await upload(file, "avatar");
                patch({ photoUrl: url });
              }}
            />
          </label>
        </section>

        <section className="cp-block">
          <h2>Social handles</h2>
          <p className="cp-note">Paste a profile URL. We never ask for passwords. Instagram and TikTok stats stay manual until official APIs are approved.</p>
          {PLATFORMS.map((platform) => {
            const current = profile.socials.find((s) => s.platform === platform);
            return (
              <div key={platform} className="cp-field">
                <span>{platform}</span>
                <input
                  defaultValue={current?.url ?? ""}
                  placeholder={`https://…`}
                  onBlur={(e) => {
                    if (e.target.value.trim()) void fetchHandle(platform, e.target.value);
                  }}
                />
              </div>
            );
          })}
          {fetchNote ? <p className="cp-note">{fetchNote}</p> : null}
        </section>

        <section className="cp-block">
          <h2>Stats</h2>
          {profile.metrics.map((m, i) => (
            <div key={i} className="cp-block">
              <Field label="Label" value={m.label} onChange={(v) => updateMetric(i, { label: v })} />
              <Field label="Value" value={m.value} onChange={(v) => updateMetric(i, { value: v })} />
              <Field label="As of" value={m.asOf} onChange={(v) => updateMetric(i, { asOf: v })} />
              <label className="cp-field">
                <span>Source</span>
                <select
                  value={m.source}
                  onChange={(e) => updateMetric(i, { source: e.target.value as Metric["source"] })}
                >
                  <option value="self_reported">Self-reported</option>
                  <option value="public_info">Public</option>
                  <option value="verified_connected_account">Verified</option>
                </select>
              </label>
            </div>
          ))}
          <button
            type="button"
            className="cp-btn cp-btn-ghost"
            onClick={() =>
              patch({
                metrics: [
                  ...profile.metrics,
                  {
                    platform: "",
                    key: "custom",
                    label: "Followers",
                    value: "",
                    source: "self_reported",
                    asOf: new Date().toISOString().slice(0, 10),
                  },
                ],
              })
            }
          >
            Add stat
          </button>
        </section>

        <section className="cp-block">
          <h2>Audience</h2>
          <Field
            label="Top countries (comma separated)"
            value={profile.audience?.topCountries?.map((c) => c.name).join(", ") ?? ""}
            onChange={(v) =>
              patch({
                audience: {
                  source: profile.audience?.source ?? "self_reported",
                  asOf: profile.audience?.asOf || new Date().toISOString().slice(0, 10),
                  topCountries: v.split(",").map((s) => s.trim()).filter(Boolean).map((name) => ({ name })),
                  ageGroups: profile.audience?.ageGroups,
                  genderSplit: profile.audience?.genderSplit,
                },
              })
            }
          />
        </section>

        <section className="cp-block">
          <h2>Photos</h2>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const url = await upload(file, "photo");
              const item: PortfolioItem = { id: uid(), mediaType: "image", mediaUrl: url, tags: [] };
              patch({ photos: [...profile.photos, item] });
            }}
          />
          {profile.photos.map((item, i) => (
            <MediaRow
              key={item.id}
              item={item}
              onChange={(next) => patch({ photos: profile.photos.map((p, idx) => (idx === i ? next : p)) })}
              onMove={(dir) => patch({ photos: move(profile.photos, i, dir) })}
            />
          ))}
        </section>

        <section className="cp-block">
          <h2>UGC videos</h2>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const url = await upload(file, "video");
              const posterUrl = await capturePoster(file);
              const item: PortfolioItem = {
                id: uid(),
                mediaType: "video",
                mediaUrl: url,
                posterUrl,
                tags: [],
              };
              patch({ videos: [...profile.videos, item] });
            }}
          />
          {profile.videos.map((item, i) => (
            <MediaRow
              key={item.id}
              item={item}
              onChange={(next) => patch({ videos: profile.videos.map((p, idx) => (idx === i ? next : p)) })}
              onMove={(dir) => patch({ videos: move(profile.videos, i, dir) })}
            />
          ))}
        </section>

        <section className="cp-block">
          <h2>Brands and testimonials</h2>
          <Field
            label="Brands worked with (comma separated)"
            value={profile.brands.join(", ")}
            onChange={(v) => patch({ brands: v.split(",").map((s) => s.trim()).filter(Boolean) })}
          />
          <Field
            label="UGC capabilities (comma separated)"
            value={profile.ugcCapabilities.join(", ")}
            onChange={(v) => patch({ ugcCapabilities: v.split(",").map((s) => s.trim()).filter(Boolean) })}
          />
          {profile.testimonials.map((t, i) => (
            <Field
              key={t.id}
              label="Testimonial"
              value={t.quote}
              onChange={(v) =>
                patch({
                  testimonials: profile.testimonials.map((row, idx) => (idx === i ? { ...row, quote: v } : row)),
                })
              }
            />
          ))}
          <button
            type="button"
            className="cp-btn cp-btn-ghost"
            onClick={() => patch({ testimonials: [...profile.testimonials, { id: uid(), quote: "" }] })}
          >
            Add testimonial
          </button>
        </section>

        <section className="cp-block">
          <h2>Services and rates</h2>
          {profile.services.map((s, i) => (
            <div key={s.id} className="cp-block">
              <Field label="Service" value={s.name} onChange={(v) => updateService(i, { name: v })} />
              <Field
                label="Starting price USD"
                value={s.startingPrice != null ? String(s.startingPrice) : ""}
                onChange={(v) => updateService(i, { startingPrice: v ? Number(v) : null })}
              />
              <label className="cp-field">
                <span>Rate visibility</span>
                <select
                  value={s.rateVisibility}
                  onChange={(e) => updateService(i, { rateVisibility: e.target.value as RateVisibility })}
                >
                  <option value="show_price">Show price</option>
                  <option value="on_request">On request</option>
                  <option value="hidden">Hidden</option>
                </select>
              </label>
              <Field label="Turnaround" value={s.turnaround ?? ""} onChange={(v) => updateService(i, { turnaround: v })} />
              <Field label="Usage rights" value={s.usageRights ?? ""} onChange={(v) => updateService(i, { usageRights: v })} />
            </div>
          ))}
          <button
            type="button"
            className="cp-btn cp-btn-ghost"
            onClick={() =>
              patch({
                services: [
                  ...profile.services,
                  { id: uid(), name: "UGC video", rateVisibility: "on_request" },
                ],
              })
            }
          >
            Add service
          </button>
          <Field label="Usage rights" value={profile.usageRights ?? ""} onChange={(v) => patch({ usageRights: v })} />
          <Field label="Turnaround" value={profile.turnaround ?? ""} onChange={(v) => patch({ turnaround: v })} />
          <label className="cp-field">
            <span>Availability</span>
            <select
              value={profile.availability ?? ""}
              onChange={(e) => patch({ availability: e.target.value as CreatorProfile["availability"] })}
            >
              <option value="">Not set</option>
              <option value="available">Open for bookings</option>
              <option value="limited">Limited availability</option>
              <option value="unavailable">Not taking bookings</option>
            </select>
          </label>
          <Field
            label="Contact email (optional)"
            value={profile.contactEmail ?? ""}
            onChange={(v) => patch({ contactEmail: v })}
          />
          <label className="cp-field">
            <span>Show email on page</span>
            <input
              type="checkbox"
              checked={Boolean(profile.showContactEmail)}
              onChange={(e) => patch({ showContactEmail: e.target.checked })}
            />
          </label>
        </section>

        <section className="cp-block">
          <h2>About and layout</h2>
          <label className="cp-field">
            <span>About</span>
            <textarea value={profile.about ?? ""} onChange={(e) => patch({ about: e.target.value })} />
          </label>
          <label className="cp-field">
            <span>Layout preset</span>
            <select
              value={profile.layoutPreset}
              onChange={(e) => patch({ layoutPreset: e.target.value as CreatorProfile["layoutPreset"] })}
            >
              <option value="portfolio_first">UGC / portfolio first</option>
              <option value="sponsored_posts">Sponsored posts / audience first</option>
            </select>
          </label>
          {SECTION_KEYS.map((key) => (
            <label key={key} className="cp-field">
              <span>
                Show {key}
                <input
                  type="checkbox"
                  checked={profile.sectionVisibility[key] !== false}
                  onChange={(e) =>
                    patch({
                      sectionVisibility: { ...profile.sectionVisibility, [key]: e.target.checked },
                    })
                  }
                />
              </span>
            </label>
          ))}
          <Field
            label="Section order (comma separated)"
            value={profile.sectionOrder.join(", ")}
            onChange={(v) =>
              patch({
                sectionOrder: v
                  .split(",")
                  .map((s) => s.trim())
                  .filter((s): s is SectionKey => (SECTION_KEYS as readonly string[]).includes(s)),
              })
            }
          />
        </section>

        <section className="cp-block">
          <h2>Publish</h2>
          <button
            type="button"
            className="cp-btn"
            onClick={() =>
              patch({
                status: profile.status === "published" ? "unpublished" : "published",
                publishedAt: new Date().toISOString(),
              })
            }
          >
            {profile.status === "published" ? "Unpublish" : "Publish"}
          </button>
        </section>
      </div>
      <div className="cp-editor-preview">
        <PublicProfile profile={preview} preview />
      </div>
    </div>
  );

  function updateMetric(i: number, p: Partial<Metric>) {
    patch({ metrics: profile.metrics.map((m, idx) => (idx === i ? { ...m, ...p } : m)) });
  }
  function updateService(i: number, p: Partial<ServiceItem>) {
    patch({ services: profile.services.map((m, idx) => (idx === i ? { ...m, ...p } : m)) });
  }
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="cp-field">
      <span>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function MediaRow({
  item,
  onChange,
  onMove,
}: {
  item: PortfolioItem;
  onChange: (item: PortfolioItem) => void;
  onMove: (dir: number) => void;
}) {
  return (
    <div className="cp-block">
      <Field label="Title" value={item.title ?? ""} onChange={(v) => onChange({ ...item, title: v })} />
      <Field label="Caption" value={item.caption ?? ""} onChange={(v) => onChange({ ...item, caption: v })} />
      <Field
        label="Tags"
        value={item.tags.join(", ")}
        onChange={(v) => onChange({ ...item, tags: v.split(",").map((s) => s.trim()).filter(Boolean) })}
      />
      <button type="button" className="cp-btn cp-btn-ghost" onClick={() => onMove(-1)}>
        Up
      </button>{" "}
      <button type="button" className="cp-btn cp-btn-ghost" onClick={() => onMove(1)}>
        Down
      </button>
    </div>
  );
}

function move<T>(list: T[], index: number, dir: number): T[] {
  const next = [...list];
  const target = index + dir;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
