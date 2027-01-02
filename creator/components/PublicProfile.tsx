"use client";

import { useEffect, useMemo, useState } from "react";
import {
  firstName,
  formatPrice,
  heroTerms,
  orderedSections,
  sourceLabel,
  visibleMetrics,
} from "@/lib/format";
import type { CreatorProfile, PortfolioItem, SectionKey } from "@/lib/types";

export default function PublicProfile({
  profile,
  source,
}: {
  profile: CreatorProfile;
  source?: string;
}) {
  const [open, setOpen] = useState<PortfolioItem | null>(null);
  const sections = useMemo(() => orderedSections(profile), [profile]);
  const terms = heroTerms(profile);
  const photos = profile.photos.filter((item) => item.visible !== false);
  const videos = profile.videos.filter((item) => item.visible !== false);
  const name = firstName(profile.displayName);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function sectionIndex(key: SectionKey) {
    return String(sections.indexOf(key) + 2).padStart(2, "0");
  }

  return (
    <div>
      {profile.isDemo ? (
        <div className="banner">Illustrative demo profile built from public information by OneTap Atelier. Not affiliated with the creator.</div>
      ) : null}
      <header className="header">
        <div className="header-inner">
          <a className="wordmark" href="/">OneTap Atelier</a>
          {sections.includes("enquire") ? <a className="quiet" href="#enquire">Brief</a> : null}
        </div>
      </header>

      <main className="wrap" style={{ paddingBottom: 80 }}>
        <section className="hero" id="top">
          <div>
            <p className="micro">01 — Creator</p>
            {profile.location ? <p className="source">{profile.location}</p> : null}
            {profile.headline ? <p className="micro">{profile.headline}</p> : null}
            <h1>{profile.displayName}</h1>
            {profile.handle ? <p>{profile.handle}</p> : null}
            {terms.length ? <p>{terms.join(" · ")}</p> : null}
            {profile.intro ? <p className="promise">{profile.intro}</p> : null}
            <div className="actions">
              {sections.includes("enquire") ? <a className="btn" href="#enquire">Send a brief</a> : null}
              {photos.length || videos.length ? <a className="btn-ghost" href="#portfolio">View portfolio</a> : null}
            </div>
            {profile.showContactEmail && profile.contactEmail ? <p className="source">Prefer email? {profile.contactEmail}</p> : null}
            <div className="chips">
              {profile.socials.map((item) => (
                <a className="chip" key={item.url} href={item.url} target="_blank" rel="noreferrer">
                  {item.platform}
                </a>
              ))}
            </div>
          </div>
          {profile.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="portrait" src={profile.photoUrl} alt={profile.displayName} />
          ) : null}
        </section>

        {sections.map((key) => {
          if (key === "brands") {
            return (
              <section className="section" key={key}>
                <p className="micro">{sectionIndex(key)} — Collaborations</p>
                <div className="brands">{profile.brands.map((brand) => <span key={brand}>{brand}</span>)}</div>
              </section>
            );
          }
          if (key === "photos") {
            return (
              <section className="section" key={key} id="portfolio">
                <p className="micro">{sectionIndex(key)} — Portfolio</p>
                <h2>Selected work</h2>
                <div className="rail">
                  {photos.map((item) => (
                    <button className="tile" type="button" key={item.id} onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", cursor: "pointer" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.mediaUrl} alt={item.title || ""} />
                      <span className="source">{item.caption || item.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          }
          if (key === "videos") {
            return (
              <section className="section" key={key} id={photos.length ? undefined : "portfolio"}>
                <p className="micro">{sectionIndex(key)} — UGC</p>
                <h2>Selected reels</h2>
                <div className="rail">
                  {videos.map((item) => (
                    <button className="tile" type="button" key={item.id} onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none" }}>
                      <video src={item.mediaUrl} poster={item.posterUrl} muted playsInline preload="metadata" />
                      <span className="source">{item.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          }
          if (key === "capabilities") {
            return (
              <section className="section" key={key}>
                <p className="micro">{sectionIndex(key)} — Capabilities</p>
                <h2>What I create</h2>
                <div className="brands">{profile.ugcCapabilities.map((item) => <span key={item}>{item}</span>)}</div>
              </section>
            );
          }
          if (key === "audience") {
            return (
              <section className="section" key={key} id="audience">
                <p className="micro">{sectionIndex(key)} — Audience</p>
                <h2>Audience and performance</h2>
                {visibleMetrics(profile).map((metric) => (
                  <div key={`${metric.platform}-${metric.key}`}>
                    <p className="micro">{metric.label}</p>
                    <p className="metric-v">{metric.value}</p>
                    <p className="source">{sourceLabel(metric.source, metric.asOf, metric.sourceNote)}</p>
                  </div>
                ))}
              </section>
            );
          }
          if (key === "services") {
            return (
              <section className="section" key={key} id="services">
                <p className="micro">{sectionIndex(key)} — Services</p>
                <h2>Services and working terms</h2>
                {profile.services.filter((item) => item.visible !== false && item.rateVisibility !== "hidden").map((item) => (
                  <article className="svc" key={item.id}>
                    <div className="svc-top">
                      <h3 style={{ margin: 0, fontFamily: "Bodoni Moda, serif", fontWeight: 400 }}>{item.name}</h3>
                      <span>{item.rateVisibility === "show_price" ? `Starting at ${formatPrice(item.startingPrice, item.currency) ?? "—"}` : "Rates on request"}</span>
                    </div>
                    {item.description ? <p className="source">{item.description}</p> : null}
                  </article>
                ))}
              </section>
            );
          }
          if (key === "about") {
            return (
              <section className="section" key={key} id="about">
                <p className="micro">{sectionIndex(key)} — About</p>
                <h2>About {name}</h2>
                <p>{profile.about || profile.bio}</p>
              </section>
            );
          }
          if (key === "enquire") {
            return (
              <section className="section" key={key} id="enquire">
                <p className="micro">{sectionIndex(key)} — Enquire</p>
                <h2>{`Tell ${name} what you need`}</h2>
                <p className="source">Sending a brief doesn&apos;t confirm a booking.</p>
                <EnquiryForm slug={profile.slug} source={source} />
              </section>
            );
          }
          if (key === "testimonials") {
            return (
              <section className="section" key={key}>
                <p className="micro">{sectionIndex(key)} — Notes</p>
                {profile.testimonials.map((item) => (
                  <blockquote key={item.id}>“{item.quote}”</blockquote>
                ))}
              </section>
            );
          }
          return null;
        })}
        <footer className="footer">Made with OneTap Atelier</footer>
      </main>

      {open ? (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <button className="btn-ghost" type="button" onClick={() => setOpen(null)} style={{ position: "absolute", top: 16, right: 16 }}>
            Close
          </button>
          {open.mediaType === "video" ? (
            <video src={open.mediaUrl} controls autoPlay playsInline poster={open.posterUrl} onClick={(event) => event.stopPropagation()} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={open.mediaUrl} alt={open.title || ""} />
          )}
        </div>
      ) : null}
    </div>
  );
}

function EnquiryForm({ slug, source }: { slug: string; source?: string }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        source,
        brandName: form.get("brandName"),
        contactName: form.get("contactName"),
        workEmail: form.get("workEmail"),
        campaignType: form.get("campaignType"),
        budgetRange: form.get("budgetRange"),
        message: form.get("message"),
        company: form.get("company"),
      }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not send.");
    else setSent(true);
  }

  if (sent) return <p>Brief sent. The creator can reply from the email you entered.</p>;

  return (
    <form onSubmit={submit}>
      <input name="company" tabIndex={-1} autoComplete="off" style={{ display: "none" }} />
      <label className="micro" htmlFor="brandName">Brand</label>
      <input id="brandName" name="brandName" required />
      <label className="micro" htmlFor="contactName">Your name</label>
      <input id="contactName" name="contactName" />
      <label className="micro" htmlFor="workEmail">Work email</label>
      <input id="workEmail" name="workEmail" type="email" required />
      <label className="micro" htmlFor="campaignType">Collaboration</label>
      <select id="campaignType" name="campaignType" defaultValue="ugc">
        <option value="ugc">UGC</option>
        <option value="sponsored">Sponsored post</option>
        <option value="ambassador">Ambassador</option>
        <option value="other">Other</option>
      </select>
      <label className="micro" htmlFor="budgetRange">Budget</label>
      <select id="budgetRange" name="budgetRange" defaultValue="not_sure">
        <option value="under_500">Under $500</option>
        <option value="500_999">$500–$999</option>
        <option value="1000_2499">$1,000–$2,499</option>
        <option value="2500_plus">$2,500+</option>
        <option value="not_sure">Not sure yet</option>
      </select>
      <label className="micro" htmlFor="message">Brief</label>
      <textarea id="message" name="message" rows={5} required />
      <div className="field-error">{error}</div>
      <button className="btn" type="submit">Send a brief</button>
    </form>
  );
}
