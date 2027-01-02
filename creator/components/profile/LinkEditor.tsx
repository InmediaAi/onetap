"use client";

import { detectLinkPlatform, LINK_LABELS, normalizeHttpsUrl } from "@/lib/links";
import { MAX_PROFILE_LINKS, type LinkPlatform, type SocialLink } from "@/lib/types";

const PLATFORMS = Object.keys(LINK_LABELS) as LinkPlatform[];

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
    <div className="cp-link-editor">
      <p className="cp-kicker">Links · {links.length} / {MAX_PROFILE_LINKS}</p>
      {links.map((link, index) => (
        <div className="cp-link-edit-row" key={`${link.url}-${index}`}>
          <input
            value={link.url}
            placeholder="https://"
            onChange={(e) => {
              const url = e.target.value;
              const normalized = normalizeHttpsUrl(url);
              update(index, {
                url,
                platform: normalized ? detectLinkPlatform(normalized) : link.platform,
              });
            }}
          />
          <select
            value={link.platform}
            onChange={(e) => update(index, { platform: e.target.value as LinkPlatform })}
          >
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {LINK_LABELS[platform]}
              </option>
            ))}
          </select>
          <input
            value={link.label || ""}
            placeholder="Custom label"
            onChange={(e) => update(index, { label: e.target.value })}
          />
          <div className="cp-link-edit-actions">
            <button type="button" onClick={() => move(index, -1)}>Up</button>
            <button type="button" onClick={() => move(index, 1)}>Down</button>
            <button type="button" onClick={() => onChange(links.filter((_, i) => i !== index))}>Remove</button>
          </div>
        </div>
      ))}
      {links.length < MAX_PROFILE_LINKS ? (
        <button
          className="cp-ghost"
          type="button"
          onClick={() => onChange([...links, { platform: "custom", url: "https://", label: "" }])}
        >
          Add link
        </button>
      ) : (
        <p className="cp-muted">You can add up to 10 links.</p>
      )}
    </div>
  );
}
