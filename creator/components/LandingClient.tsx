"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";

interface LookupField {
  label: string;
  value: string;
  source: string;
}
interface LookupLink {
  platform: string;
  handle: string;
  fields: LookupField[];
  note: string;
}
interface Suggestion {
  id: string;
  caption: string;
  thumbnailUrl?: string;
  source: string;
}
interface Lookup {
  handle: string;
  displayName: string;
  intro: string;
  avatarUrl?: string;
  links: LookupLink[];
  suggestions: Suggestion[];
  emptyPrompts: string[];
}

export default function LandingClient({ authConfigured }: { authConfigured: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claiming, setClaiming] = useState(false);

  async function findProfile() {
    setError("");
    setLookup(null);
    setLoading(true);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not read that link.");
        return;
      }
      setLookup(data);
    } catch {
      setError("Could not read that link.");
    } finally {
      setLoading(false);
    }
  }

  async function claim(event: React.FormEvent) {
    event.preventDefault();
    setClaimError("");
    setClaiming(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || "Could not sign up.");
        return;
      }
      if (data.needsConfirmation) {
        setClaimError(data.message || "Check your email to confirm the account, then log in.");
        return;
      }
      window.location.href = data.next || "/editor";
    } catch {
      setClaimError("Could not sign up.");
    } finally {
      setClaiming(false);
    }
  }

  async function oauth(provider: "google" | "apple") {
    const sb = createBrowserSupabase();
    if (!sb) {
      setClaimError("Sign-in needs the shared Supabase project.");
      return;
    }
    sessionStorage.setItem("cp_claim_links", text);
    await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/editor` },
    });
  }

  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="micro">Creator profile</p>
          <h1>One link. A page brands can book from.</h1>
          <p className="promise">Your Instagram shows your world. OneTap shows brands how to work with you.</p>
        </div>
        <div>
          <label className="micro" htmlFor="links">
            Paste your Instagram, TikTok, YouTube or X link
          </label>
          <textarea
            id="links"
            className="paste"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="https://www.instagram.com/yourhandle"
          />
          <div className="field-error">{error}</div>
          <div className="actions">
            <button className="btn" type="button" onClick={findProfile} disabled={loading}>
              {loading ? "Looking up" : "See the preview"}
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="wrap section">
          <p className="micro">Preview</p>
          <div className="shimmer" />
          <div className="shimmer" style={{ width: "70%" }} />
          <div className="shimmer" style={{ width: "46%" }} />
        </section>
      ) : null}

      {lookup ? (
        <section className="wrap section">
          <p className="micro">Preview</p>
          <h2>We found @{lookup.handle}</h2>
          <div className="chips">
            {lookup.links.map((link) => (
              <span className="chip" key={`${link.platform}-${link.handle}`}>
                {link.platform} · @{link.handle}
              </span>
            ))}
          </div>
          {lookup.links.flatMap((link) =>
            link.fields.map((item) => (
              <p key={`${link.handle}-${item.label}`}>
                <strong>{item.value}</strong> · {item.label}
                <br />
                <span className="source">{item.source}</span>
              </p>
            )),
          )}
          {lookup.links.map((link) =>
            link.note && !link.fields.length ? (
              <p className="source" key={`${link.handle}-note`}>
                {link.note}
              </p>
            ) : null,
          )}
          <div className="preview-frame" style={{ marginTop: 16 }}>
            <p className="micro">Profile being assembled</p>
            {lookup.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="draft-avatar" src={lookup.avatarUrl} alt="" />
            ) : null}
            <h2 style={{ fontSize: 36 }}>{lookup.displayName || `@${lookup.handle}`}</h2>
            {lookup.intro ? <p className="source">{lookup.intro}</p> : null}
            {lookup.emptyPrompts.map((prompt) => (
              <p className="source" key={prompt}>
                {prompt}
              </p>
            ))}
            {lookup.suggestions.length ? (
              <div className="rail">
                {lookup.suggestions.map((item) => (
                  <figure key={item.id}>
                    {item.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbnailUrl} alt="" />
                    ) : null}
                    <figcaption className="source">
                      {item.caption}
                      <br />
                      {item.source}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : null}
          </div>

          <p className="source" style={{ marginTop: 16 }}>
            Connect Instagram is coming soon. Verified audience insights use Instagram Login. No Instagram password is asked.
          </p>

          <form onSubmit={claim} style={{ marginTop: 18 }}>
            <p className="micro">Claim this profile</p>
            <label className="micro" htmlFor="email">
              Email
            </label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label className="micro" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            <p className="source">
              {authConfigured
                ? "Use the same email as onetapatelier.com. No social password is asked."
                : "Supabase is not configured in this preview, so the claim is stored locally. No verification email is sent."}
            </p>
            <div className="field-error">{claimError}</div>
            <div className="actions">
              <button className="btn" type="submit" disabled={claiming}>
                Sign up and finish the profile
              </button>
              <button className="btn-ghost" type="button" onClick={() => oauth("google")}>
                Continue with Google
              </button>
              <button className="btn-ghost" type="button" onClick={() => oauth("apple")}>
                Continue with Apple
              </button>
            </div>
          </form>
        </section>
      ) : null}
    </>
  );
}
