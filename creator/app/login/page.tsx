"use client";

import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import { createBrowserSupabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not log in.");
      return;
    }
    window.location.href = "/dashboard";
  }

  async function oauth(provider: "google" | "apple") {
    const sb = createBrowserSupabase();
    if (!sb) {
      setError("Sign-in needs the shared Supabase project.");
      return;
    }
    await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
    });
  }

  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ padding: "48px 20px 80px", maxWidth: 520 }}>
        <p className="micro">Account</p>
        <h1>Log in</h1>
        <p className="source">Same email login as onetapatelier.com.</p>
        <form onSubmit={submit}>
          <label className="micro" htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="micro" htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="field-error">{error}</div>
          <div className="actions">
            <button className="btn" type="submit">Log in</button>
            <button className="btn-ghost" type="button" onClick={() => oauth("google")}>Continue with Google</button>
            <button className="btn-ghost" type="button" onClick={() => oauth("apple")}>Continue with Apple</button>
          </div>
        </form>
      </main>
    </>
  );
}
