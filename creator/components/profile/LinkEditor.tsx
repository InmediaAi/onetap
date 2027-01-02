"use client";

import { detectLinkPlatform, LINK_LABELS, normalizeHttpsUrl } from "@/lib/links";
import { MAX_PROFILE_LINKS, type LinkPlatform, type SocialLink } from "@/lib/types";

const PLATFORMS = (Object.keys(LINK_LABELS) as LinkPlatform[]).filter((platform) => platform !== "other");

export default function LinkEditor({
  links,
  onChange,
}: {
  links: SocialLink[];
  onChange: (links: SocialLink[]) => void;
}) {
  function update(index: number, patch: Partial<SocialLink>) {
    onChange(links.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...links];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="link-editor">
      <p className="cp-source">Links · {links.length} / {MAX_PROFILE_LINKS}</p>
      {links.length === 0 ? <p className="empty-copy">Add the Instagram, shop, or site a brand should open.</p> : null}
      {links.map((link, index) => (
        <div className="link-card" key={link.id || `link-${index}`}>
          <label className="field-label">
            URL
            <input
              className="field"
              value={link.url}
              placeholder="https://"
              onChange={(e) => {
                const url = e.target.value;
                const normalized = normalizeHttpsUrl(url);
                const detected = normalized && url.includes(".") ? detectLinkPlatform(normalized) : link.platform;
                update(index, { url, platform: detected === "custom" ? link.platform : detected });
              }}
              onBlur={(e) => {
                const normalized = normalizeHttpsUrl(e.target.value);
                if (!normalized) return;
                update(index, { url: normalized, platform: detectLinkPlatform(normalized) });
              }}
            />
          </label>
          <div className="link-card-meta">
            <label className="field-label">
              Platform
              <select className="field" value={link.platform} onChange={(e) => update(index, { platform: e.target.value as LinkPlatform })}>
                {PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>{LINK_LABELS[platform]}</option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Label
              <input className="field" value={link.label || ""} placeholder="Label" onChange={(e) => update(index, { label: e.target.value })} />
            </label>
          </div>
          <div className="icon-stack">
            <button className="quiet" type="button" onClick={() => move(index, -1)}>Up</button>
            <button className="quiet" type="button" onClick={() => move(index, 1)}>Down</button>
            <button className="quiet" type="button" onClick={() => onChange(links.filter((_, i) => i !== index))}>Remove</button>
          </div>
        </div>
      ))}
      {links.length < MAX_PROFILE_LINKS ? (
        <button
          className="quiet"
          type="button"
          onClick={() => onChange([...links, { id: crypto.randomUUID(), platform: "custom", url: "", label: "" }])}
        >
          Add link
        </button>
      ) : (
        <p className="cp-muted">You can add up to 10 links.</p>
      )}
    </div>
  );
}
