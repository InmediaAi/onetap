"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useState } from "react";
import type { CreatorProfile, PortfolioItem, ServiceItem } from "@/lib/types";
import LinkEditor from "./LinkEditor";

export type EditorKey =
  | "hero"
  | "stats"
  | "brands"
  | "videos"
  | "photos"
  | "capabilities"
  | "audience"
  | "stories"
  | "services"
  | "about"
  | "footer";

export default function SectionEditor({
  section,
  profile,
  patch,
  upload,
}: {
  section: EditorKey;
  profile: CreatorProfile;
  patch: (partial: Partial<CreatorProfile>) => void;
  upload: (file: File, kind: "avatar" | "portfolio") => void;
}) {
  const [undo, setUndo] = useState<{ label: string; restore: () => void } | null>(null);

  function rememberUndo(label: string, restore: () => void) {
    setUndo({ label, restore });
  }

  return (
    <div className="editor-stack">
      {undo ? (
        <div className="undo-bar">
          <span>{undo.label} removed</span>
          <button type="button" onClick={() => { undo.restore(); setUndo(null); }}>Undo</button>
        </div>
      ) : null}

      {section === "hero" ? (
        <>
          <label className="field-label">Name<input className="field" value={profile.displayName} onChange={(e) => patch({ displayName: e.target.value })} /></label>
          <label className="field-label">Handle<input className="field" value={profile.handle || ""} onChange={(e) => patch({ handle: e.target.value })} /></label>
          <label className="field-label">Niche<input className="field" value={profile.headline || ""} onChange={(e) => patch({ headline: e.target.value })} /></label>
          <label className="field-label">City<input className="field" value={profile.location || ""} onChange={(e) => patch({ location: e.target.value })} /></label>
          <label className="field-label">Languages<input className="field" value={(profile.languages || []).join(", ")} onChange={(e) => patch({ languages: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} /></label>
          <label className="field-label">Bio<textarea className="field" rows={4} value={profile.intro || ""} onChange={(e) => patch({ intro: e.target.value, bio: e.target.value })} /></label>
          <label className="field-label">Primary button<input className="field" value={profile.ctaPrimary || ""} onChange={(e) => patch({ ctaPrimary: e.target.value })} /></label>
          <label className="field-label">Secondary button<input className="field" value={profile.ctaSecondary || ""} onChange={(e) => patch({ ctaSecondary: e.target.value })} /></label>
          <label className="file-pick">Profile photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "avatar")} /></label>
          <LinkEditor links={profile.socials} onChange={(socials) => patch({ socials })} />
        </>
      ) : null}

      {section === "stats" ? (
        <>
          {profile.metrics.map((metric, index) => (
            <label className="field-label" key={`${metric.platform}-${metric.key}-${index}`}>
              {metric.label}
              <input
                className="field"
                value={metric.value}
                disabled={metric.source === "verified_connected_account" || metric.source === "public_info"}
                onChange={(e) => patch({ metrics: profile.metrics.map((item, i) => i === index ? { ...item, value: e.target.value } : item) })}
              />
            </label>
          ))}
          <button className="cp-ghost" type="button" onClick={() => patch({ metrics: [...profile.metrics, { platform: "instagram", key: `custom_${Date.now()}`, label: "Followers", value: "", source: "self_reported", asOf: new Date().toISOString().slice(0, 10) }] })}>Add stat</button>
        </>
      ) : null}

      {section === "brands" ? (
        <label className="field-label">Collaborations, separated by commas
          <input className="field" value={profile.brands.join(", ")} onChange={(e) => patch({ brands: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
        </label>
      ) : null}

      {section === "videos" ? <MediaList items={profile.videos} onChange={(videos) => patch({ videos })} onUpload={(file) => upload(file, "portfolio")} onRemove={rememberUndo} /> : null}
      {section === "photos" ? <MediaList items={profile.photos} onChange={(photos) => patch({ photos })} onUpload={(file) => upload(file, "portfolio")} onRemove={rememberUndo} /> : null}

      {section === "capabilities" ? (
        (["intro", "categories", "lengths", "scripting", "formats", "delivery", "rawFootage"] as const).map((key) => (
          <label className="field-label" key={key}>{key}
            <input className="field" value={profile.capabilities?.[key] || ""} onChange={(e) => patch({ capabilities: { ...profile.capabilities, [key]: e.target.value } })} />
          </label>
        ))
      ) : null}

      {section === "audience" ? (
        <label className="field-label">Audience notes
          <textarea
            className="field"
            rows={6}
            value={JSON.stringify(profile.audience || { source: "self_reported", asOf: new Date().toISOString().slice(0, 10) }, null, 2)}
            onChange={(e) => {
              try { patch({ audience: JSON.parse(e.target.value) }); } catch { /* keep typing */ }
            }}
          />
        </label>
      ) : null}

      {section === "stories" ? (
        <>
          {(profile.caseStudies || []).map((item, index) => (
            <label className="field-label" key={item.id}>Brand
              <input className="field" value={item.brandName} onChange={(e) => patch({ caseStudies: profile.caseStudies.map((row, i) => i === index ? { ...row, brandName: e.target.value } : row) })} />
            </label>
          ))}
          <button className="cp-ghost" type="button" onClick={() => patch({ caseStudies: [...(profile.caseStudies || []), { id: crypto.randomUUID(), brandName: "Brand", tags: [] }] })}>Add case study</button>
          {profile.testimonials.map((item, index) => (
            <label className="field-label" key={item.id}>Quote
              <textarea className="field" rows={3} value={item.quote} onChange={(e) => patch({ testimonials: profile.testimonials.map((row, i) => i === index ? { ...row, quote: e.target.value } : row) })} />
            </label>
          ))}
          <button className="cp-ghost" type="button" onClick={() => patch({ testimonials: [...profile.testimonials, { id: crypto.randomUUID(), quote: "A short note from a brand." }] })}>Add testimonial</button>
        </>
      ) : null}

      {section === "services" ? (
        <>
          {profile.services.map((item, index) => (
            <div className="link-card" key={item.id}>
              <div className="link-card-fields">
                <input className="field" value={item.name} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, name: e.target.value } : row) })} />
                <select className="field" value={item.rateVisibility} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, rateVisibility: e.target.value as ServiceItem["rateVisibility"] } : row) })}>
                  <option value="show_price">Show price</option>
                  <option value="on_request">Rates on request</option>
                  <option value="hidden">Hidden</option>
                </select>
                <input className="field" type="number" value={item.startingPrice ?? ""} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, startingPrice: e.target.value ? Number(e.target.value) : null } : row) })} />
              </div>
              <button className="icon-btn" type="button" aria-label="Remove rate" onClick={() => {
                const previous = profile.services;
                patch({ services: previous.filter((_, i) => i !== index) });
                setUndo({ label: item.name, restore: () => patch({ services: previous }) });
              }}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className="cp-ghost" type="button" onClick={() => patch({ services: [...profile.services, { id: crypto.randomUUID(), name: "New deliverable", rateVisibility: "on_request", group: "ugc" }] })}>Add row</button>
        </>
      ) : null}

      {section === "about" ? (
        <label className="field-label">About<textarea className="field" rows={6} value={profile.about || ""} onChange={(e) => patch({ about: e.target.value })} /></label>
      ) : null}

      {section === "footer" ? (
        <>
          <label className="field-label">Privacy<input className="field" value={profile.footer?.privacyHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, privacyHref: e.target.value } })} /></label>
          <label className="field-label">Terms<input className="field" value={profile.footer?.termsHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, termsHref: e.target.value } })} /></label>
          <label className="field-label">Report<input className="field" value={profile.footer?.reportHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, reportHref: e.target.value } })} /></label>
        </>
      ) : null}
    </div>
  );
}

function MediaList({
  items,
  onChange,
  onUpload,
  onRemove,
}: {
  items: PortfolioItem[];
  onChange: (items: PortfolioItem[]) => void;
  onUpload: (file: File) => void;
  onRemove: (label: string, restore: () => void) => void;
}) {
  function move(index: number, dir: -1 | 1) {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }
  return (
    <>
      <label className="file-pick">Add photo or video<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} /></label>
      {items.length === 0 ? <p className="empty-copy">Nothing here yet. Add a reel or still, then reorder it.</p> : null}
      {items.map((item, index) => (
        <div className="media-edit" key={item.id}>
          {item.mediaType === "video" ? <video src={item.mediaUrl} poster={item.posterUrl} muted /> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.mediaUrl} alt="" />
          )}
          <div className="link-card-fields">
            <input className="field" value={item.title || ""} placeholder="Title" onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, title: e.target.value } : row))} />
            <input className="field" value={item.caption || ""} placeholder="Caption" onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, caption: e.target.value } : row))} />
            <select className="field" value={item.workKind || ""} onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, workKind: (e.target.value || undefined) as PortfolioItem["workKind"] } : row))}>
              <option value="">Tag</option>
              <option value="paid">Paid collaboration</option>
              <option value="gifted">Gifted</option>
              <option value="sample">Sample work</option>
            </select>
          </div>
          <div className="icon-stack">
            <button className="icon-btn" type="button" aria-label="Move up" onClick={() => move(index, -1)}><ChevronUp size={16} /></button>
            <button className="icon-btn" type="button" aria-label="Move down" onClick={() => move(index, 1)}><ChevronDown size={16} /></button>
            <button className="icon-btn" type="button" aria-label="Remove" onClick={() => {
              const previous = items;
              onChange(previous.filter((_, i) => i !== index));
              onRemove(item.title || "Item", () => onChange(previous));
            }}><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}
