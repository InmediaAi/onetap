"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";

/**
 * Edit the try-on clips that auto-scroll behind the /curator heading.
 * One public video URL per line. Stored in tryon_showcase (singleton).
 * Empty = the hero falls back to plain text.
 */
export default function TryonShowcaseAdmin({ password }: { password: string }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/tryon-showcase", {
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
      const res = await fetch("/api/admin/tryon-showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, urls }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save.");
      setText((data.urls ?? []).join("\n"));
      toast.success("Curator hero clips saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-card">
      <h2 className="admin-subtitle">Curator hero clips</h2>
      <p className="admin-hint">
        Public video URLs for the auto-scrolling try-on strip behind the{" "}
        <a className="admin-inline-btn" href="/curator" target="_blank" rel="noreferrer">
          /curator
        </a>{" "}
        heading. One URL per line. Empty = the hero shows plain text.
      </p>
      <textarea
        className="admin-input admin-textarea"
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"https://…/tryon-1.mp4\nhttps://…/tryon-2.mp4"}
      />
      <button className="btn-line admin-btn" type="button" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save clips"}
      </button>
    </div>
  );
}
