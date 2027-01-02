"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { isPhotoType, isReelType } from "@/lib/format";
import type { CreatorProfile, Suggestion } from "@/lib/types";
import LinkEditor from "./LinkEditor";

const STEPS = ["Profile", "Showcase", "Links", "Rates"];

export default function ShowcasePicker({ initial }: { initial: CreatorProfile }) {
  const [profile, setProfile] = useState(initial);
  const [step, setStep] = useState(0);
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

  async function saveProfile() {
    await fetch("/api/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile }),
    });
  }

  async function submit(skip: boolean) {
    setBusy(true);
    setError("");
    await saveProfile();
    const res = await fetch("/api/me/showcase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skip, reelIds, photoIds, socials: profile.socials }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) setError(data.error || "Could not save the showcase.");
    else window.location.href = data.next || `/${profile.slug}?edit=1`;
  }

  return (
    <main className="cp onboarding">
      <div className="cp-wrap onboarding-wrap">
        <p className="cp-kicker">Step {step + 1} of {STEPS.length}</p>
        <div className="stepper" aria-hidden="true">
          {STEPS.map((label, index) => (
            <span key={label} className={index <= step ? "is-on" : ""} />
          ))}
        </div>
        <p className="step-labels">{STEPS.join(" · ")}</p>
        <h1>{STEPS[step]}</h1>

        {step === 0 ? (
          <div className="editor-stack">
            <label className="field-label">Name<input className="field" value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} /></label>
            <label className="field-label">Niche<input className="field" value={profile.headline || ""} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} /></label>
            <label className="field-label">City<input className="field" value={profile.location || ""} onChange={(e) => setProfile({ ...profile, location: e.target.value })} /></label>
            <label className="field-label">Bio<textarea className="field" rows={4} value={profile.intro || ""} onChange={(e) => setProfile({ ...profile, intro: e.target.value, bio: e.target.value })} /></label>
          </div>
        ) : null}

        {step === 1 ? (
          <>
            <p className="cp-muted">Tap the work brands should see. Reels {reelIds.length} of 6. Photos {photoIds.length} of 9.</p>
            <MediaGrid items={reels} selected={reelIds} onToggle={(id) => toggle(reelIds, id, setReelIds, 6)} empty="No recent reels came back. You can skip and add work later." />
            <p className="cp-kicker" style={{ marginTop: 24 }}>Photos</p>
            <MediaGrid items={photos} selected={photoIds} onToggle={(id) => toggle(photoIds, id, setPhotoIds, 9)} empty="No recent photos came back. You can skip and upload later." />
          </>
        ) : null}

        {step === 2 ? <LinkEditor links={profile.socials} onChange={(socials) => setProfile({ ...profile, socials })} /> : null}

        {step === 3 ? (
          <div className="editor-stack">
            <p className="cp-muted">Add a starting rate, or leave this and set rates on the page.</p>
            <label className="field-label">Service
              <input className="field" value={profile.services[0]?.name || ""} onChange={(e) => setProfile({ ...profile, services: [{ id: profile.services[0]?.id || crypto.randomUUID(), name: e.target.value, rateVisibility: profile.services[0]?.rateVisibility || "on_request", startingPrice: profile.services[0]?.startingPrice ?? null, currency: "USD", group: "ugc" }, ...profile.services.slice(1)] })} />
            </label>
            <label className="field-label">Starting price
              <input className="field" type="number" value={profile.services[0]?.startingPrice ?? ""} onChange={(e) => setProfile({ ...profile, services: [{ id: profile.services[0]?.id || crypto.randomUUID(), name: profile.services[0]?.name || "UGC video", rateVisibility: e.target.value ? "show_price" : "on_request", startingPrice: e.target.value ? Number(e.target.value) : null, currency: "USD", group: "ugc" }, ...profile.services.slice(1)] })} />
            </label>
          </div>
        ) : null}

        <div className="field-error">{error}</div>
        <div className="onboarding-actions">
          {step > 0 ? <button className="cp-ghost" type="button" onClick={() => setStep(step - 1)}>Back</button> : null}
          {step < STEPS.length - 1 ? (
            <button className="cp-solid" type="button" onClick={() => setStep(step + 1)}>Continue</button>
          ) : (
            <button className="cp-solid" type="button" disabled={busy} onClick={() => void submit(false)}>{busy ? "Saving" : "Save and edit page"}</button>
          )}
          {step === 1 ? (
            <button className="cp-ghost" type="button" disabled={busy} onClick={() => void submit(true)}>Skip, pick my best</button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function MediaGrid({
  items,
  selected,
  onToggle,
  empty,
}: {
  items: Suggestion[];
  selected: string[];
  onToggle: (id: string) => void;
  empty: string;
}) {
  if (!items.length) return <p className="empty-copy">{empty}</p>;
  return (
    <div className="media-grid">
      {items.map((item) => {
        const on = selected.includes(item.id);
        return (
          <button key={item.id} type="button" className={on ? "media-tile is-on" : "media-tile"} onClick={() => onToggle(item.id)}>
            {item.thumbnailUrl || item.mediaUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.thumbnailUrl || item.mediaUrl} alt="" />
            ) : <span className="media-fallback" />}
            {on ? <span className="media-check"><Check size={14} /></span> : null}
          </button>
        );
      })}
    </div>
  );
}
