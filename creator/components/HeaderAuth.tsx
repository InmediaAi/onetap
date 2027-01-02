"use client";

import { useEffect, useState } from "react";
import AuthSheet from "./AuthSheet";

export type HeaderSession = {
  user?: { email: string } | null;
  next?: string | null;
  profile?: { slug: string } | null;
} | null;

export default function HeaderAuth({ initial = null }: { initial?: HeaderSession }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signup" | "login">("login");
  const [session, setSession] = useState<HeaderSession>(initial);
  const [ready, setReady] = useState(Boolean(initial));
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    void fetch("/api/me/session")
      .then((res) => res.json())
      .then((data) => {
        setSession(data);
        setReady(true);
      })
      .catch(() => {
        setSession({ next: null });
        setReady(true);
      });
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  if (!ready) return <span className="header-auth-slot" aria-hidden="true" />;

  if (session?.user) {
    const slug = session.profile?.slug;
    return (
      <>
        <div className="header-auth header-auth-wide">
          {slug ? <a className="quiet" href={`/${slug}`}>My page</a> : null}
          {slug ? <a className="quiet" href={`/${slug}?edit=1`}>Edit</a> : null}
          <a className="quiet" href="/dashboard">Dashboard</a>
          <button className="quiet" type="button" onClick={() => void logout()}>Log out</button>
        </div>
        <button className="quiet header-menu-btn" type="button" onClick={() => setMenuOpen(true)}>Menu</button>
        {menuOpen ? (
          <div className="auth-scrim" onClick={() => setMenuOpen(false)}>
            <div className="auth-sheet" role="dialog" aria-label="Account" onClick={(event) => event.stopPropagation()}>
              <div className="sheet-handle" aria-hidden="true" />
              <div className="account-menu">
                {slug ? <a href={`/${slug}`}>My page</a> : null}
                {slug ? <a href={`/${slug}?edit=1`}>Edit</a> : null}
                <a href="/dashboard">Dashboard</a>
                <button type="button" onClick={() => void logout()}>Log out</button>
                <button type="button" onClick={() => setMenuOpen(false)}>Close</button>
              </div>
            </div>
          </div>
        ) : null}
      </>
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
