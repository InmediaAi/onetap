"use client";

import { useEffect, useId, useRef, useState } from "react";
import { authCallbackUrl, browserOrigin } from "@/lib/redirect";
import { createBrowserSupabase } from "@/lib/supabase/client";

type Mode = "signup" | "login";

export default function AuthSheet({
  open,
  mode,
  claimText,
  nextPath,
  onClose,
  onMode,
}: {
  open: boolean;
  mode: Mode;
  claimText?: string;
  nextPath?: string;
  onClose: () => void;
  onMode: (mode: Mode) => void;
}) {
  const titleId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "onetap-auth" && typeof event.data.next === "string") {
        window.location.href = event.data.next;
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!open) return;
    setError("");
    setCheckEmail(false);
    const timer = window.setTimeout(() => emailRef.current?.focus(), 40);
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose, mode]);

  if (!open) return null;

  const next = nextPath || (mode === "signup" || claimText ? "/onboarding" : "/dashboard");

  async function finish(path: string) {
    window.location.href = path;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (claimText) sessionStorage.setItem("cp_claim_links", claimText);
      const res = await fetch(mode === "signup" ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, text: claimText || "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not continue.");
        return;
      }
      if (data.needsConfirmation) {
        setCheckEmail(true);
        return;
      }
      await finish(data.next || next);
    } catch {
      setError("Could not continue.");
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "apple") {
    const sb = createBrowserSupabase();
    if (!sb) {
      setError("Sign-in needs the shared Supabase project.");
      return;
    }
    if (claimText) sessionStorage.setItem("cp_claim_links", claimText);
    const redirectTo = `${authCallbackUrl(browserOrigin(), next)}&popup=1`;
    const popup = window.open("about:blank", "onetap-auth", "popup=yes,width=480,height=720");
    const { data, error: oauthError } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (oauthError || !data.url) {
      popup?.close();
      setError(oauthError?.message || "Could not start that sign-in.");
      return;
    }
    if (popup) {
      popup.location.href = data.url;
      const started = Date.now();
      const timer = window.setInterval(async () => {
        if (popup.closed || Date.now() - started > 120000) {
          window.clearInterval(timer);
          const session = await fetch("/api/me/session").then((res) => res.json()).catch(() => null);
          if (session?.user) window.location.href = session.next || next;
        }
      }, 700);
      return;
    }
    window.location.href = data.url;
  }

  async function resend() {
    const sb = createBrowserSupabase();
    if (!sb) return;
    const { error: resendError } = await sb.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: authCallbackUrl(browserOrigin(), "/onboarding") },
    });
    if (resendError) setError(resendError.message);
    else setResent(true);
  }

  return (
    <div className="auth-scrim" onClick={onClose}>
      <div
        className="auth-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="auth-sheet-bar">
          <p className="micro">{mode === "signup" ? "Create your page" : "Welcome back"}</p>
          <button className="auth-close" type="button" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>
        <h2 id={titleId}>{checkEmail ? "Check your email" : mode === "signup" ? "Sign up" : "Log in"}</h2>
        {checkEmail ? (
          <div>
            <p>We sent a confirmation link to <strong>{email}</strong>. Open it on this device to finish creating your page. You will land back here, still in the flow.</p>
            <p className="source">If the email is missing, check spam. The link returns to this creator site, not another OneTap page.</p>
            <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
            <div className="actions">
              <button className="btn" type="button" onClick={() => void resend()}>{resent ? "Sent again" : "Resend email"}</button>
              <button className="btn-ghost" type="button" onClick={() => { setCheckEmail(false); onMode("login"); }}>I already confirmed</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label className="micro" htmlFor="auth-email">Email</label>
            <input
              ref={emailRef}
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label className="micro" htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === "signup" ? 8 : 1}
            />
            <p className="source">Same email as onetapatelier.com. No Instagram password is asked.</p>
            <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
            <div className="auth-actions">
              <button className="btn" type="submit" disabled={busy}>
                {busy ? "Please wait" : mode === "signup" ? "Create account" : "Log in"}
              </button>
              <button className="btn-ghost" type="button" onClick={() => void oauth("google")}>Continue with Google</button>
              <button className="btn-ghost" type="button" onClick={() => void oauth("apple")}>Continue with Apple</button>
            </div>
            <p className="auth-switch">
              {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
              <button type="button" onClick={() => onMode(mode === "signup" ? "login" : "signup")}>
                {mode === "signup" ? "Log in" : "Sign up"}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
