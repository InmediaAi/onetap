"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { detectLinkPlatform, LINK_LABELS, normalizeHttpsUrl } from "@/lib/links";
import { MAX_PROFILE_LINKS, type LinkPlatform, type SocialLink } from "@/lib/types";
import LinkIcon from "./LinkIcons";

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
    <div className="link-editor">
      <p className="cp-kicker">Links · {links.length} / {MAX_PROFILE_LINKS}</p>
      {links.length === 0 ? <p className="empty-copy">Add the Instagram, shop, or site a brand should open.</p> : null}
      {links.map((link, index) => (
        <div className="link-card" key={`${link.url}-${index}`}>
          <div className="link-card-icon"><LinkIcon platform={link.platform} /></div>
          <div className="link-card-fields">
            <input
              className="field"
              value={link.url}
              placeholder="https://"
              onChange={(e) => {
                const url = e.target.value;
                const normalized = normalizeHttpsUrl(url);
                update(index, { url, platform: normalized ? detectLinkPlatform(normalized) : link.platform });
              }}
            />
            <div className="link-card-meta">
              <select className="field" value={link.platform} onChange={(e) => update(index, { platform: e.target.value as LinkPlatform })}>
                {PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>{LINK_LABELS[platform]}</option>
                ))}
              </select>
              <input className="field" value={link.label || ""} placeholder="Label" onChange={(e) => update(index, { label: e.target.value })} />
            </div>
          </div>
          <div className="icon-stack">
            <button className="icon-btn" type="button" aria-label="Move up" onClick={() => move(index, -1)}><ChevronUp size={16} /></button>
            <button className="icon-btn" type="button" aria-label="Move down" onClick={() => move(index, 1)}><ChevronDown size={16} /></button>
            <button className="icon-btn" type="button" aria-label="Remove link" onClick={() => onChange(links.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
      {links.length < MAX_PROFILE_LINKS ? (
        <button className="cp-ghost" type="button" onClick={() => onChange([...links, { platform: "custom", url: "https://", label: "" }])}>
          Add link
        </button>
      ) : (
        <p className="cp-muted">You can add up to 10 links.</p>
      )}
    </div>
  );
}
