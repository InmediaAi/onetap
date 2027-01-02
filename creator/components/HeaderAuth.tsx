"use client";

import { useEffect, useState } from "react";
import AuthSheet from "./AuthSheet";

export default function HeaderAuth() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signup" | "login">("login");
  const [session, setSession] = useState<{ next?: string | null; profile?: { slug: string } | null } | null>(null);

  useEffect(() => {
    void fetch("/api/me/session")
      .then((res) => res.json())
      .then((data) => setSession(data))
      .catch(() => setSession({ next: null }));
  }, []);

  if (session?.profile?.slug) {
    return (
      <div className="header-auth">
        <a className="quiet" href={`/${session.profile.slug}`}>My page</a>
        <a className="quiet" href={`/${session.profile.slug}?edit=1`}>Edit</a>
      </div>
    );
  }

  return (
    <>
      <button
        className="quiet"
        type="button"
        onClick={() => {
          setMode("login");
          setOpen(true);
        }}
      >
        Log in
      </button>
      <AuthSheet open={open} mode={mode} onClose={() => setOpen(false)} onMode={setMode} />
    </>
  );
}
