"use client";

import { useEffect, useState } from "react";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import type { CreatorProfile } from "@/lib/types";

const POLL_MS = 1200;
const TIMEOUT_MS = 45000;

export default function OnboardingWait() {
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    async function readProfile(): Promise<CreatorProfile | null> {
      const res = await fetch("/api/me/onboarding");
      if (!res.ok) return null;
      const data = (await res.json()) as { profile?: CreatorProfile | null };
      return data.profile || null;
    }

    async function claim(): Promise<CreatorProfile | null> {
      const res = await fetch("/api/me/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => null)) as { profile?: CreatorProfile; error?: string } | null;
      if (!res.ok) throw new Error(data?.error || "Could not open the draft.");
      return data?.profile || null;
    }

    async function poll() {
      const started = Date.now();
      try {
        const claimed = await claim();
        if (!cancelled && claimed) {
          setProfile(claimed);
          return;
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not open the draft.");
      }

      while (!cancelled && Date.now() - started < TIMEOUT_MS) {
        const next = await readProfile().catch(() => null);
        if (!cancelled && next) {
          setProfile(next);
          return;
        }
        await new Promise((resolve) => {
          timer = window.setTimeout(resolve, POLL_MS);
        });
      }
      if (!cancelled) setTimedOut(true);
    }

    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  async function continueManually() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/me/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => null)) as { profile?: CreatorProfile; error?: string } | null;
      if (data?.profile) {
        setProfile(data.profile);
        return;
      }
      const ready = await fetch("/api/me/onboarding").then((item) => item.json()) as { profile?: CreatorProfile | null };
      if (ready.profile) {
        setProfile(ready.profile);
        return;
      }
      setError(data?.error || "The draft is still opening. You can continue and fill the page yourself.");
      const blank = await fetch("/api/me/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "" }),
      });
      const blankData = (await blank.json().catch(() => null)) as { profile?: CreatorProfile } | null;
      if (blankData?.profile) setProfile(blankData.profile);
    } catch {
      setError("The draft is still opening. You can continue and fill the page yourself.");
    } finally {
      setBusy(false);
    }
  }

  if (profile) return <ShowcasePicker initial={profile} />;

  return (
    <main className="wrap" style={{ padding: "64px 20px", maxWidth: 520 }}>
      <h1>Opening your page</h1>
      <p className="source">The Instagram draft is coming in. This usually takes a moment.</p>
      {timedOut ? (
        <>
          <p className="source">This is taking longer than usual. You can keep waiting, or continue and fill the page yourself.</p>
          <button className="btn" type="button" disabled={busy} onClick={() => void continueManually()} style={{ marginTop: 24 }}>
            {busy ? "Opening" : "Continue"}
          </button>
        </>
      ) : null}
      <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
    </main>
  );
}
