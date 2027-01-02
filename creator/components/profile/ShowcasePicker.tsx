"use client";

import { useMemo, useState } from "react";
import { isPhotoType, isReelType } from "@/lib/format";
import type { CreatorProfile } from "@/lib/types";
import LinkEditor from "./LinkEditor";

export default function ShowcasePicker({ initial }: { initial: CreatorProfile }) {
  const [profile, setProfile] = useState(initial);
  const [reelIds, setReelIds] = useState<string[]>([]);
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reels = useMemo(() => (profile.suggestions || []).filter((item) => isReelType(item.mediaType)), [profile.suggestions]);
  const photos = useMemo(() => (profile.suggestions || []).filter((item) => isPhotoType(item.mediaType)), [profile.suggestions]);

  function toggle(list: string[], id: string, setList: (next: string[]) => void, max: number) {
    if (list.includes(id)) setList(list.filter((item) => item !== id));
    else if (list.length < max) setList([...list, id]);
  }

  async function submit(skip: boolean) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/me/showcase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skip, reelIds, photoIds, socials: profile.socials }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) setError(data.error || "Could not save the showcase.");
    else window.location.href = data.next || `/${profile.slug}`;
  }

  return (
    <main className="cp">
      <div className="cp-wrap" style={{ padding: "48px 22px 80px" }}>
        <p className="cp-kicker">Onboarding</p>
        <h1 style={{ fontSize: 48 }}>Choose your showcase</h1>
        <p className="cp-muted">Tick the reels and photos brands should see. If you skip, we pick the best performing public posts.</p>

        <section className="cp-section">
          <p className="cp-kicker">Your links</p>
          <LinkEditor links={profile.socials} onChange={(socials) => setProfile({ ...profile, socials })} />
        </section>

        <section className="cp-section">
          <p className="cp-kicker">Reels · {reelIds.length} / 6</p>
          <div className="cp-rail">
            {reels.map((item) => (
              <button key={item.id} type="button" className="cp-card reel" onClick={() => toggle(reelIds, item.id, setReelIds, 6)} style={{ border: reelIds.includes(item.id) ? "2px solid #141210" : "2px solid transparent", background: "none", textAlign: "left" }}>
                {item.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnailUrl} alt="" />
                ) : null}
                <p>{item.caption}</p>
                <p className="cp-source">{item.source}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="cp-section">
          <p className="cp-kicker">Photos · {photoIds.length} / 9</p>
          <div className="cp-rail">
            {photos.map((item) => (
              <button key={item.id} type="button" className="cp-card" onClick={() => toggle(photoIds, item.id, setPhotoIds, 9)} style={{ border: photoIds.includes(item.id) ? "2px solid #141210" : "2px solid transparent", background: "none", textAlign: "left" }}>
                {item.thumbnailUrl || item.mediaUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnailUrl || item.mediaUrl} alt="" />
                ) : null}
                <p>{item.caption}</p>
                <p className="cp-source">{item.source}</p>
              </button>
            ))}
          </div>
        </section>

        {(profile.photos.length || profile.videos.length) ? (
          <p className="cp-muted">Uploaded files already on the draft stay available in edit mode.</p>
        ) : null}

        <div className="field-error">{error}</div>
        <div className="cp-actions">
          <button className="cp-solid" type="button" disabled={busy} onClick={() => void submit(false)}>Use selected work</button>
          <button className="cp-ghost" type="button" disabled={busy} onClick={() => void submit(true)}>Skip and pick the best performing</button>
        </div>
      </div>
    </main>
  );
}
