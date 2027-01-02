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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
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
    setFieldError("");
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

  function validate(): boolean {
    if (!email.includes("@")) {
      setFieldError("Enter a valid email.");
      return false;
    }
    if (mode === "signup" && password.length < 8) {
      setFieldError("Use at least 8 characters.");
      return false;
    }
    if (!password) {
      setFieldError("Enter your password.");
      return false;
    }
    setFieldError("");
    return true;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate()) return;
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
        const message = String(data.error || "Could not continue.");
        setError(
          /rate limit/i.test(message)
            ? "We couldn't send the email just now. Please try again in a few minutes."
            : /already taken/i.test(message)
              ? "Could not reserve that page address. Try again."
              : message,
        );
        return;
      }
      if (data.needsConfirmation) {
        setCheckEmail(true);
        return;
      }
      window.location.href = data.next || next;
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
    setBusy(true);
    if (claimText) sessionStorage.setItem("cp_claim_links", claimText);
    const redirectTo = `${authCallbackUrl(browserOrigin(), next)}&popup=1`;
    const popup = window.open("about:blank", "onetap-auth", "popup=yes,width=480,height=720");
    const { data, error: oauthError } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: true },
    });
    setBusy(false);
    if (oauthError || !data.url) {
      popup?.close();
      setError(oauthError?.message || "Could not start that sign-in.");
      return;
    }
    if (popup) {
      popup.location.href = data.url;
      return;
    }
    window.location.href = data.url;
  }

  async function resend() {
    const sb = createBrowserSupabase();
    if (!sb) return;
    setBusy(true);
    const { error: resendError } = await sb.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: authCallbackUrl(browserOrigin(), "/onboarding") },
    });
    setBusy(false);
    if (resendError) setError(resendError.message);
    else setResent(true);
  }

  return (
    <div className="auth-scrim" onClick={onClose}>
      <div className="auth-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="auth-sheet-bar">
          <div className="auth-toggle" role="tablist">
            <button type="button" className={mode === "login" ? "is-on" : ""} onClick={() => onMode("login")}>Log in</button>
            <button type="button" className={mode === "signup" ? "is-on" : ""} onClick={() => onMode("signup")}>Sign up</button>
          </div>
          <button className="quiet" type="button" onClick={onClose}>Close</button>
        </div>
        <h2 id={titleId}>{checkEmail ? "Check your email" : mode === "signup" ? "Create your page" : "Welcome back"}</h2>
        {checkEmail ? (
          <div className="confirm-state">
            <p>We sent a confirmation link to <strong>{email}</strong>. Open it to continue. You will land back on this creator site.</p>
            <p className="source">Check spam if it is not there in a minute.</p>
            <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
            <button className="btn" type="button" disabled={busy} onClick={() => void resend()}>{resent ? "Sent again" : busy ? "Sending" : "Resend email"}</button>
            <button className="btn-ghost" type="button" onClick={() => { setCheckEmail(false); onMode("login"); }}>I already confirmed</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <label className="field-label" htmlFor="auth-email">Email</label>
            <input ref={emailRef} className="field" id="auth-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className="field-label" htmlFor="auth-password">Password</label>
            <div className="password-row">
              <input className="field" id="auth-password" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button className="quiet" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <p className="source">One account for OneTap Atelier and your creator page. We never ask for your Instagram password.</p>
            <div className="field-error" role={fieldError || error ? "alert" : undefined}>{fieldError || error}</div>
            <div className="auth-actions">
              <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait" : mode === "signup" ? "Create account" : "Log in"}</button>
              <button className="btn-ghost" type="button" disabled={busy} onClick={() => void oauth("google")}>Continue with Google</button>
              <button className="btn-ghost" type="button" disabled={busy} onClick={() => void oauth("apple")}>Continue with Apple</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
