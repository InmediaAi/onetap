"use client";

import { useEffect, useMemo, useState } from "react";
import { isPhotoType, isReelType } from "@/lib/format";
import { autoPickShowcase } from "@/lib/showcase";
import type { CreatorProfile, Suggestion } from "@/lib/types";
import DeliverableEditor from "./DeliverableEditor";
import LinkEditor from "./LinkEditor";

const STEPS = ["Profile", "Showcase", "Links", "Deliverables"];

export default function ShowcasePicker({ initial }: { initial: CreatorProfile }) {
  const [profile, setProfile] = useState(initial);
  const [step, setStep] = useState(0);
  const followers = (profile.suggestions || []).find((item) => item.followers)?.followers;
  const picks = useMemo(() => autoPickShowcase(profile.suggestions || [], followers), [profile.suggestions, followers]);
  const [reelIds, setReelIds] = useState<string[]>(() => picks.reels.map((item) => item.id));
  const [photoIds, setPhotoIds] = useState<string[]>(() => picks.photos.map((item) => item.id));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reels = useMemo(() => (profile.suggestions || []).filter((item) => isReelType(item.mediaType, item.permalink)), [profile.suggestions]);
  const photos = useMemo(() => (profile.suggestions || []).filter((item) => isPhotoType(item.mediaType, item.permalink)), [profile.suggestions]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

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
        <div className="stepper" aria-hidden="true">
          {STEPS.map((label, index) => (
            <span key={label} className={index <= step ? "is-on" : ""} />
          ))}
        </div>
        <h1>{STEPS[step]}</h1>
        <p className="step-labels">Step {step + 1} of {STEPS.length} · {STEPS.join(" · ")}</p>

        {step === 0 ? (
          <div className="editor-stack">
            <p className="cp-muted">Drafted from the public bio and captions. Edit anything before you continue.</p>
            <label className="field-label">Name<input className="field" value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} /></label>
            <label className="field-label">Niche<input className="field" value={profile.headline || ""} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} /></label>
            <label className="field-label">City<input className="field" value={profile.location || ""} onChange={(e) => setProfile({ ...profile, location: e.target.value })} /></label>
            <label className="field-label">Bio<textarea className="field" rows={4} value={profile.intro || ""} onChange={(e) => setProfile({ ...profile, intro: e.target.value, bio: e.target.value })} /></label>
          </div>
        ) : null}

        {step === 1 ? (
          <>
            <p className="cp-muted">
              The strongest public {reels.length ? "reels and stills" : "stills"} from this account are already selected. Tap to change them.
              {reels.length ? ` Reels ${reelIds.length} selected of ${reels.length}.` : " This account has no public reels."} Photos {photoIds.length} selected of {photos.length}.
            </p>
            {reels.length ? (
              <MediaGrid items={reels} selected={reelIds} onToggle={(id) => toggle(reelIds, id, setReelIds, 6)} empty="No public reels came back for this account. You can add your own later." />
            ) : null}
            <h2 style={{ marginTop: 28 }}>Photos</h2>
            <MediaGrid items={photos} selected={photoIds} onToggle={(id) => toggle(photoIds, id, setPhotoIds, 9)} empty="No public photos came back for this account. You can upload your own later." />
          </>
        ) : null}

        {step === 2 ? <LinkEditor links={profile.socials} onChange={(socials) => setProfile({ ...profile, socials })} /> : null}

        {step === 3 ? (
          <DeliverableEditor
            services={profile.services}
            ratesHidden={Boolean(profile.ratesHidden)}
            sectionHidden={profile.sectionVisibility.services === false}
            onChange={(services) => setProfile({ ...profile, services })}
            onRatesHidden={(ratesHidden) => setProfile({ ...profile, ratesHidden })}
            onSectionHidden={(hidden) => setProfile({ ...profile, sectionVisibility: { ...profile.sectionVisibility, services: !hidden } })}
          />
        ) : null}

        <div className="field-error">{error}</div>
        <div className="onboarding-actions">
          {step > 0 ? <button className="quiet" type="button" onClick={() => setStep(step - 1)}>Back</button> : null}
          {step < STEPS.length - 1 ? (
            <button className="cp-solid" type="button" onClick={() => setStep(step + 1)}>Continue</button>
          ) : (
            <button className="cp-solid" type="button" disabled={busy} onClick={() => void submit(false)}>{busy ? "Saving" : "Save and edit page"}</button>
          )}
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
            {on ? <span className="media-check">Selected</span> : null}
          </button>
        );
      })}
    </div>
  );
}
