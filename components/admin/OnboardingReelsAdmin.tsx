"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";

/**
 * Edit the images shown in the auto-scrolling wall on the onboarding sign-in
 * screen. One public image URL per line. Stored in onboarding_reels (singleton).
 * Empty = the wall falls back to curated catalog piece images.
 */
export default function OnboardingReelsAdmin({ password }: { password: string }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/onboarding-reels", {
        headers: { "x-admin-password": password },
      });
      if (res.ok) setText(((await res.json()).urls ?? []).join("\n"));
    } catch {
      /* ignore */
    }
  }, [password]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setBusy(true);
    const urls = text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/admin/onboarding-reels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, urls }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save.");
      setText((data.urls ?? []).join("\n"));
      toast.success("Onboarding reels saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-card">
      <h2 className="admin-subtitle">Onboarding reels</h2>
      <p className="admin-hint">
        Public image URLs for the scrolling wall on the onboarding sign-in screen.
        One URL per line (best with ~9+ for a full wall). Empty = curated catalog
        piece images are used automatically.
      </p>
      <textarea
        className="admin-input admin-textarea"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"https://…/piece-1.jpg\nhttps://…/piece-2.jpg"}
      />
      <button className="btn-line admin-btn" type="button" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save reels"}
      </button>
    </div>
  );
}
