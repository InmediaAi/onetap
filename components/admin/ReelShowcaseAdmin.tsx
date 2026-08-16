"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";

/**
 * Edit the clips that auto-scroll in the "Reels made on OneTap" rail on the
 * /reel landing. One public video URL per line. Stored in reel_showcase
 * (singleton) — separate from the Curator hero clips. Empty = the rail hides.
 */
export default function ReelShowcaseAdmin({ password }: { password: string }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/reel-showcase", {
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
      const res = await fetch("/api/admin/reel-showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, urls }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save.");
      setText((data.urls ?? []).join("\n"));
      toast.success("Reel showcase clips saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-card">
      <h2 className="admin-subtitle">Reel showcase clips</h2>
      <p className="admin-hint">
        Public video URLs for the auto-scrolling “Reels made on OneTap” rail on the{" "}
        <a className="admin-inline-btn" href="/reel" target="_blank" rel="noreferrer">
          /reel
        </a>{" "}
        landing. Separate from the Curator hero — use different references here. One
        URL per line. Empty = the rail is hidden.
      </p>
      <textarea
        className="admin-input admin-textarea"
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"https://…/reel-1.mp4\nhttps://…/reel-2.mp4"}
      />
      <button className="btn-line admin-btn" type="button" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save clips"}
      </button>
    </div>
  );
}
