"use client";

import { useEffect, useMemo, useState } from "react";
import type { CreatorProfile, PortfolioItem, SectionKey } from "@/lib/creator-profile/types";
import {
  firstName,
  formatPrice,
  heroTerms,
  orderedSections,
  sourceLabel,
  visibleMetrics,
} from "@/lib/creator-profile/format";
import HorizontalRow from "./HorizontalRow";
import Lightbox from "./Lightbox";
import EnquiryForm from "./EnquiryForm";

const NAV: { href: string; label: string; section?: SectionKey }[] = [
  { href: "#portfolio", label: "Portfolio", section: "photos" },
  { href: "#audience", label: "Audience", section: "audience" },
  { href: "#services", label: "Rates", section: "services" },
  { href: "#about", label: "About", section: "about" },
];

export default function PublicProfile({
  profile,
  source,
  preview,
}: {
  profile: CreatorProfile;
  source?: string;
  preview?: boolean;
}) {
  const [open, setOpen] = useState<PortfolioItem | null>(null);
  const [copied, setCopied] = useState(false);
  const sections = useMemo(() => orderedSections(profile), [profile]);
  const terms = heroTerms(profile);
  const photos = profile.photos.filter((p) => p.visible !== false);
  const videos = profile.videos.filter((p) => p.visible !== false);
  const name = firstName(profile.displayName);

  useEffect(() => {
    if (preview) return;
    void fetch("/api/creator-profile/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: profile.slug, source }),
    });
  }, [preview, profile.isDemo, profile.slug, source]);

  async function share() {
    const url = `${window.location.origin}/creator/${profile.slug}${source ? `?src=${source}` : ""}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  function sectionIndex(key: SectionKey) {
    return String(sections.indexOf(key) + 2).padStart(2, "0");
  }

  return (
    <div className="cp">
      {profile.isDemo ? (
        <div className="cp-demo">
          Demo profile built from public information by OneTap Atelier. Not affiliated or endorsed by
          the creator.
        </div>
      ) : null}
      {preview ? <div className="cp-demo">Preview: only you can see this</div> : null}

      <header className="cp-nav">
        <div className="cp-nav-inner">
          <a className="cp-wordmark" href="/">
            OneTap Atelier
          </a>
          <nav className="cp-nav-links">
            {NAV.filter((n) => !n.section || sections.includes(n.section) || (n.section === "photos" && sections.includes("videos"))).map(
              (n) => (
                <a key={n.href} href={n.href}>
                  {n.label}
                </a>
              ),
            )}
          </nav>
          <div className="cp-nav-right">
            <button type="button" className="cp-share" onClick={share} style={{ background: "none", border: 0, cursor: "pointer" }}>
              {copied ? "Copied" : "Share"}
            </button>
            {sections.includes("enquire") ? (
              <a className="cp-brief" href="#enquire">
                Brief
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <p className="cp-lead">
        Everything you need to brief {name} in one place: work
        {sections.includes("services") ? ", rates" : ""}
        {profile.usageRights ? ", usage" : ""} and a direct brief.
      </p>

      <section className="cp-hero cp-reveal" id="top">
        <div>
          <div className="cp-kicker-row">
            <span className="cp-kicker">01 — Creator</span>
            {profile.location ? <span className="cp-loc">{profile.location}</span> : null}
          </div>
          {profile.headline || profile.niches.length ? (
            <p className="cp-kicker">{profile.headline || profile.niches.join(" · ")}</p>
          ) : null}
          <h1 className="cp-name">{profile.displayName}</h1>
          {profile.handle ? <p className="cp-handle">{profile.handle}</p> : null}
          {terms.length ? <p className="cp-terms">{terms.join(" · ")}</p> : null}
          {profile.isDemo && profile.slug === "storm" ? (
            <p className="cp-note">
              Starting price from her public portfolio · as of 31 Dec 2026 · to be confirmed by the creator
            </p>
          ) : null}
          {profile.intro ? <p className="cp-intro">{profile.intro}</p> : null}
          <div className="cp-actions">
            {sections.includes("enquire") ? (
              <a className="cp-btn" href="#enquire">
                Send a brief
              </a>
            ) : null}
            {photos.length || videos.length ? (
              <a className="cp-btn cp-btn-ghost" href="#portfolio">
                View portfolio
              </a>
            ) : null}
          </div>
          {profile.showContactEmail && profile.contactEmail ? (
            <p className="cp-email">Prefer email? {profile.contactEmail}</p>
          ) : profile.isDemo && !profile.contactEmail ? (
            <p className="cp-email">Prefer email? Business email to be added by the creator</p>
          ) : null}
          {profile.socials.length ? (
            <div className="cp-socials">
              {profile.socials.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                  {s.platform === "other" ? s.handle || "Link" : s.platform}
                </a>
              ))}
            </div>
          ) : null}
        </div>
        {profile.photoUrl ? (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="cp-portrait" src={profile.photoUrl} alt={profile.displayName} />
            {profile.isDemo ? (
              <p className="cp-portrait-cap">
                {profile.slug === "storm"
                  ? "Public portfolio still · collected 31 Dec 2026"
                  : "Public Instagram post · collected 31 Dec 2026 · not labelled as an ad"}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {sections.map((key) => {
        if (key === "brands") {
          return (
            <section key={key} className="cp-sec cp-reveal">
              <p className="cp-kicker">{sectionIndex(key)} — Collaborations</p>
              <div className="cp-brands">
                {profile.brands.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </div>
            </section>
          );
        }
        if (key === "photos") {
          return (
            <section key={key} className="cp-sec cp-reveal" id="portfolio">
              <p className="cp-kicker">{sectionIndex(key)} — Portfolio</p>
              <h2>Selected work</h2>
              <HorizontalRow items={photos} kind="photo" onOpen={setOpen} />
            </section>
          );
        }
        if (key === "videos") {
          return (
            <section key={key} className="cp-sec cp-reveal" id={photos.length ? undefined : "portfolio"}>
              <p className="cp-kicker">{sectionIndex(key)} — UGC</p>
              <h2>Selected reels</h2>
              <HorizontalRow items={videos} kind="reel" onOpen={setOpen} />
            </section>
          );
        }
        if (key === "capabilities") {
          return (
            <section key={key} className="cp-sec cp-reveal">
              <p className="cp-kicker">{sectionIndex(key)} — Capabilities</p>
              <h2>What I create</h2>
              <div className="cp-brands">
                {profile.ugcCapabilities.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </section>
          );
        }
        if (key === "audience") {
          return (
            <section key={key} className="cp-sec cp-reveal" id="audience">
              <p className="cp-kicker">{sectionIndex(key)} — Audience</p>
              <h2>Audience and performance</h2>
              <div className="cp-metrics">
                {visibleMetrics(profile).map((m) => (
                  <div key={`${m.platform}-${m.key}-${m.label}`}>
                    <p className="cp-kicker">{m.label}</p>
                    <p className="cp-metric-v">{m.value}</p>
                    <p className="cp-metric-s">{sourceLabel(m.source, m.asOf)}</p>
                  </div>
                ))}
              </div>
              {profile.audience?.topCountries?.length ? (
                <p className="cp-note">
                  Top locations: {profile.audience.topCountries.map((c) => c.name).join(", ")} ·{" "}
                  {sourceLabel(profile.audience.source, profile.audience.asOf)}
                </p>
              ) : null}
            </section>
          );
        }
        if (key === "testimonials") {
          return (
            <section key={key} className="cp-sec cp-reveal">
              <p className="cp-kicker">{sectionIndex(key)} — Collaborations</p>
              <h2>What brands say</h2>
              {profile.testimonials.map((t) => (
                <blockquote key={t.id} className="cp-quote">
                  “{t.quote}”
                  <footer className="cp-note">
                    {[t.authorName, t.authorRole, t.brandName].filter(Boolean).join(" · ")} · Testimonial
                    shared by creator
                  </footer>
                </blockquote>
              ))}
            </section>
          );
        }
        if (key === "services") {
          return (
            <section key={key} className="cp-sec cp-reveal" id="services">
              <p className="cp-kicker">{sectionIndex(key)} — Services</p>
              <h2>Services and working terms</h2>
              {profile.services
                .filter((s) => s.visible !== false && s.rateVisibility !== "hidden")
                .map((s) => (
                  <article key={s.id} className="cp-svc">
                    <div className="cp-svc-top">
                      <h3>{s.name}</h3>
                      <span>
                        {s.rateVisibility === "show_price"
                          ? `Starting at ${formatPrice(s.startingPrice, s.currency) ?? "—"}`
                          : "Rates on request"}
                      </span>
                    </div>
                    {s.description ? <p className="cp-note">{s.description}</p> : null}
                    {s.turnaround || s.usageRights ? (
                      <p className="cp-note">{[s.turnaround, s.usageRights].filter(Boolean).join(" · ")}</p>
                    ) : null}
                  </article>
                ))}
              {profile.usageRights ? <p className="cp-note">Usage rights: {profile.usageRights}</p> : null}
            </section>
          );
        }
        if (key === "about") {
          return (
            <section key={key} className="cp-sec cp-reveal" id="about">
              <p className="cp-kicker">{sectionIndex(key)} — About</p>
              <h2>About {name}</h2>
              <p className="cp-intro">{profile.about || profile.bio}</p>
            </section>
          );
        }
        if (key === "enquire") {
          return (
            <section key={key} className="cp-sec cp-reveal" id="enquire">
              <p className="cp-kicker">{sectionIndex(key)} — Enquire</p>
              <h2>Send a brief</h2>
              <EnquiryForm slug={profile.slug} firstName={name} source={source} />
            </section>
          );
        }
        return null;
      })}

      <footer className="cp-foot">
        Made with OneTap Atelier
        {profile.updatedAt ? ` · Last updated ${profile.updatedAt.slice(0, 10)}` : ""}
      </footer>

      {sections.includes("enquire") ? (
        <div className="cp-sticky">
          <a className="cp-brief" href="#enquire">
            Send a brief
          </a>
        </div>
      ) : null}

      <Lightbox item={open} onClose={() => setOpen(null)} />
    </div>
  );
}
