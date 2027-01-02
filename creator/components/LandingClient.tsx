"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import {
  HANDLE_CHIPS,
  LANDING_POSTER,
  LANDING_VIDEO,
  type LandingCreator,
} from "@/lib/landing";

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

const CALLOUTS = [
  { title: "Portfolio and reels", body: "The work a brand should see first, in a row they can swipe." },
  { title: "Audience and stats", body: "Each number carries a source and a date, so a buyer can trust it." },
  { title: "Services and starting rates", body: "You choose what is public, what is on request, and what stays hidden." },
  { title: "A brief, not a DM", body: "Budget, deliverables, and deadline land in your inbox as a structured note." },
  { title: "PDF media kit", body: "One file to send when a brand asks for the deck." },
  { title: "Your own URL", body: "A clean address for the first line of your bio." },
];

const COMPARE_ROWS = [
  { point: "Everything in one place", email: "A mailbox", pile: "A list of links", dm: "A chat thread", page: "The page itself" },
  { point: "How a brand starts", email: "A blank email", pile: "They hunt for rates", dm: "“hey collab?”", page: "A brief with budget, deliverables, deadline" },
  { point: "What gets lost", email: "Buried in inbox", pile: "The next click", dm: "The thread", page: "The enquiry stays with the page" },
  { point: "Rates", email: "Asked again each time", pile: "Usually missing", dm: "Negotiated in DMs", page: "Shown only how you choose" },
  { point: "Stats", email: "A screenshot, maybe", pile: "Rarely labelled", dm: "Unclear", page: "Verified or self-reported, with a date" },
  { point: "How it looks", email: "A contact line", pile: "A pile of links", dm: "A private chat", page: "A page that reads as a business" },
  { point: "What you can see", email: "Nothing", pile: "Clicks, sometimes", dm: "The last message", page: "Who viewed and who enquired" },
];

const STEPS = [
  { n: "1", title: "Paste your link", body: "Instagram, TikTok, YouTube, or X. The handle is read from the URL." },
  { n: "2", title: "We pre-fill from public data", body: "Name, photo, and public counts appear with their source. No password." },
  { n: "3", title: "Edit, add work and rates", body: "Drop in the reels, the lookbook, and the starting prices you want shown." },
  { n: "4", title: "Share one link", body: "Put it first in your bio. Brands open it, then send a brief." },
];

const FAQS = [
  { q: "Do you ask for my Instagram password?", a: "No. Public fields come from the link you paste. Anything else, you type." },
  { q: "Where do the numbers come from?", a: "Public fetches show the source and the date. Instagram Graph API fields are labelled Public, via Instagram API, and the date. Anything you type is labelled self-reported." },
  { q: "Can I hide my rates?", a: "Yes. Each service can show a starting price, say on request, or stay off the page." },
  { q: "What if the lookup cannot find me?", a: "You still get a draft. Fill the name, photo, work, and rates yourself, then publish." },
  { q: "Is this the same login as onetapatelier.com?", a: "Yes. Use the same email. Google and Apple work here too." },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function PasteBlock({
  id,
  text,
  setText,
  error,
  loading,
  onSubmit,
  showChips,
}: {
  id: string;
  text: string;
  setText: (value: string) => void;
  error: string;
  loading: boolean;
  onSubmit: () => void;
  showChips?: boolean;
}) {
  const [chipIndex, setChipIndex] = useState(0);

  useEffect(() => {
    if (!showChips) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setChipIndex((current) => (current + 1) % HANDLE_CHIPS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [showChips]);

  const placeholder = HANDLE_CHIPS[chipIndex]?.value || "https://www.instagram.com/yourhandle";

  return (
    <form
      className="paste-block"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="sr-only" htmlFor={id}>
        Paste your Instagram, TikTok, YouTube or X link
      </label>
      <div className="paste-row">
        <input
          id={id}
          className="paste-hero"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          autoComplete="url"
          inputMode="url"
        />
        <button className="btn paste-go" type="submit" disabled={loading}>
          {loading ? "Looking up" : "Build my page"}
        </button>
      </div>
      <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
      {showChips ? (
        <div className="handle-chips" aria-label="Example handles">
          {HANDLE_CHIPS.map((chip, index) => (
            <button
              key={chip.label}
              className={index === chipIndex ? "handle-chip is-on" : "handle-chip"}
              type="button"
              onClick={() => setText(chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      ) : null}
    </form>
  );
}

export default function LandingClient({
  authConfigured,
  creators,
  creatorMode,
}: {
  authConfigured: boolean;
  creators: LandingCreator[];
  creatorMode: "live" | "examples" | "hidden";
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [claimError, setClaimError] = useState("");
  const [claiming, setClaiming] = useState(false);
  const previewRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      video.removeAttribute("autoplay");
    }
  }, []);

  function looksLikeProfileLink(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (/instagram\.com|tiktok\.com|youtube\.com|youtu\.be|x\.com|twitter\.com/i.test(trimmed)) return true;
    return /^@?[A-Za-z0-9._]{2,30}$/.test(trimmed);
  }

  async function findProfile() {
    setError("");
    setLookup(null);
    if (!looksLikeProfileLink(text)) {
      setError("Paste an Instagram, TikTok, YouTube, or X link.");
      return;
    }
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
      window.requestAnimationFrame(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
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
      <section className="hero-v2">
        <div className="wrap hero-v2-inner">
          <p className="micro">Creator profile</p>
          <h1>One link brands can actually book from.</h1>
          <p className="hero-deck">
            Paste the profile already in your bio. We fill the public details. You add the work, the rates, and the brief.
          </p>
          <PasteBlock
            id="links"
            text={text}
            setText={setText}
            error={error}
            loading={loading}
            onSubmit={findProfile}
            showChips
          />
          <p className="hero-micro">Free · 2 minutes · No Instagram password</p>
        </div>
      </section>

      {loading ? (
        <section className="wrap section preview-anchor" ref={previewRef}>
          <p className="micro">Preview</p>
          <div className="shimmer" />
          <div className="shimmer" style={{ width: "70%" }} />
          <div className="shimmer" style={{ width: "46%" }} />
        </section>
      ) : null}

      {lookup ? (
        <section className="wrap section preview-anchor" ref={previewRef}>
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
            {lookup.links.some((link) => link.platform === "instagram")
              ? "Connect Instagram is coming soon. Verified audience insights use Instagram Login. No Instagram password is asked."
              : "Public lookup fills what it can. You add the rest. No social password is asked."}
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

      <section className="section">
        <div className="wrap">
          <p className="micro">The page</p>
          <h2>What you get</h2>
          <p className="section-deck">A page a brand can read in one sitting, then send a real brief.</p>
          <div className="what-grid">
            <figure className="device">
              <div className="device-bar" aria-hidden="true">
                <span />
                <span />
                <span />
                <em>creator.onetapatelier.com</em>
              </div>
              <video
                ref={videoRef}
                className="device-video"
                autoPlay
                muted
                loop
                playsInline
                poster={LANDING_POSTER}
                preload="metadata"
              >
                <source src={LANDING_VIDEO} type="video/mp4" />
              </video>
              <figcaption className="source">Illustrative example — fictional creator, sample data.</figcaption>
            </figure>
            <ul className="callouts">
              {CALLOUTS.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="micro">The usual options</p>
          <h2>Why not just an email in your bio?</h2>
          <p className="section-deck">A booking needs more than a contact line.</p>
          <div className="compare-cards">
            {COMPARE_ROWS.map((row) => (
              <article className="compare-card" key={row.point}>
                <h3 className="step-title">{row.point}</h3>
                <p><span>Email in bio</span>{row.email}</p>
                <p><span>Link pile</span>{row.pile}</p>
                <p><span>DM “rates?”</span>{row.dm}</p>
                <p className="is-page"><span>OneTap page</span>{row.page}</p>
              </article>
            ))}
          </div>
          <div className="compare-wrap">
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col"> </th>
                  <th scope="col">Email in bio</th>
                  <th scope="col">Link pile</th>
                  <th scope="col">DM “rates?”</th>
                  <th scope="col">OneTap page</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.point}>
                    <th scope="row">{row.point}</th>
                    <td>{row.email}</td>
                    <td>{row.pile}</td>
                    <td>{row.dm}</td>
                    <td>{row.page}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="micro">How it works</p>
          <h2>Four steps</h2>
          <p className="section-deck">From the link in your bio to a page a brand can book from.</p>
          <div className="steps steps-4">
            {STEPS.map((step) => (
              <div key={step.n}>
                <p className="micro">{step.n}</p>
                <h3 className="step-title">{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {creatorMode !== "hidden" && creators.length ? (
        <section className="section">
          <div className="wrap">
            <p className="micro">{creatorMode === "examples" ? "Examples" : "Live"}</p>
            <h2>Creators on OneTap</h2>
            <p className="section-deck">
              {creatorMode === "examples"
                ? "Fictional pages for this preview. Not real users."
                : "Published pages a brand can open."}
            </p>
          </div>
          <div className="creator-rail">
            {creators.map((creator) => {
              const inner = (
                <>
                  {creator.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={creator.photoUrl} alt="" />
                  ) : (
                    <div className="creator-ph" aria-hidden="true">
                      {initials(creator.name)}
                    </div>
                  )}
                  {creator.example ? <span className="example-tag">Example</span> : null}
                  <p className="micro">
                    {creator.niche}
                    {creator.city ? ` · ${creator.city}` : ""}
                  </p>
                  <h3 className="creator-name">{creator.name}</h3>
                </>
              );
              return creator.example ? (
                <article className="creator-card" key={creator.slug}>
                  {inner}
                </article>
              ) : (
                <Link className="creator-card" href={`/${creator.slug}`} key={creator.slug}>
                  {inner}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="wrap">
          <p className="micro">Pricing</p>
          <h2>Free to publish</h2>
          <p className="section-deck">The public page is free. Pro is coming later. No payment is taken.</p>
          <div className="price-grid">
            <div className="price-card">
              <p className="micro">Free</p>
              <h3 className="step-title">The public page</h3>
              <p>Profile, portfolio, labelled stats, brief form, and a shareable link.</p>
            </div>
            <div className="price-card">
              <p className="micro">Coming soon</p>
              <h3 className="step-title">Pro · $9/month or $79/year</h3>
              <p>Pitch tracking, views by source, reply templates, custom domain, and stats refresh.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap faq">
          <p className="micro">FAQ</p>
          <h2>Straight answers</h2>
          <p className="section-deck">The questions that come up before anyone pastes a link.</p>
          {FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="section close-cta">
        <div className="wrap hero-v2-inner">
          <p className="micro">Start here</p>
          <h2>Start with the link already in your bio.</h2>
          <p className="section-deck">Paste it. See the draft. Keep what is true, then publish.</p>
          <PasteBlock
            id="links-close"
            text={text}
            setText={setText}
            error={error}
            loading={loading}
            onSubmit={findProfile}
          />
          <p className="hero-micro">Free · 2 minutes · No Instagram password</p>
        </div>
      </section>
    </>
  );
}
