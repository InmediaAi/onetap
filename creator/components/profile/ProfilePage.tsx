"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  capabilityLines,
  compactSource,
  firstName,
  formatDate,
  formatDuration,
  formatPrice,
  galleryItems,
  heroStats,
  lookbookPhotos,
  publicSections,
  visibleReels,
  workKindLabel,
} from "@/lib/format";
import type { CreatorProfile, PortfolioItem, SectionKey, ServiceItem } from "@/lib/types";
import HorizontalRail from "./HorizontalRail";
import LinkEditor from "./LinkEditor";
import LinkRow from "./LinkRow";
import ShareSheet from "./ShareSheet";

const NAV: { key: string; href: string; label: string }[] = [
  { key: "videos", href: "#reels", label: "Reels" },
  { key: "photos", href: "#lookbook", label: "Lookbook" },
  { key: "audience", href: "#audience", label: "Audience" },
  { key: "services", href: "#rates", label: "Rates" },
  { key: "enquire", href: "#enquire", label: "Enquire" },
];

export default function ProfilePage({
  initial,
  source,
  isOwner = false,
  startEditing = false,
  shareBase,
}: {
  initial: CreatorProfile;
  source?: string;
  isOwner?: boolean;
  startEditing?: boolean;
  shareBase: string;
}) {
  const [profile, setProfile] = useState(initial);
  const [editing, setEditing] = useState(startEditing);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [liveShare, setLiveShare] = useState(false);
  const [open, setOpen] = useState<PortfolioItem | null>(null);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState("reels");
  const [prefill, setPrefill] = useState("");
  const saveTimer = useRef<number | null>(null);
  const sections = useMemo(() => publicSections(profile), [profile]);
  const stats = heroStats(profile);
  const reels = visibleReels(profile).filter((item) => {
    if (filter === "all") return true;
    if (filter === "ugc") return item.tags.includes("ugc") || !item.tags.includes("sponsored");
    if (filter === "sponsored") return item.workKind === "paid" || item.tags.includes("sponsored");
    return item.tags.includes(filter) || (item.category || "").toLowerCase() === filter;
  });
  const lookbook = lookbookPhotos(profile);
  const gallery = galleryItems(profile);
  const shareUrl = `${shareBase}/${profile.slug}?src=share`;
  const name = firstName(profile.displayName);

  useEffect(() => {
    setProfile(initial);
  }, [initial]);

  useEffect(() => {
    const nodes = document.querySelectorAll(".cp-reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-in");
        });
      },
      { threshold: 0.16 },
    );
    nodes.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, [profile, editing]);

  useEffect(() => {
    const ids = ["reels", "lookbook", "audience", "rates", "enquire"];
    function onScroll() {
      let current = ids[0];
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= 120) current = id;
      }
      setActive(current);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        setShareOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function patch(partial: Partial<CreatorProfile>) {
    setProfile((current) => {
      const next = { ...current, ...partial };
      if (isOwner) queueSave(next);
      return next;
    });
  }

  function queueSave(next: CreatorProfile) {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void autosave(next);
    }, 700);
  }

  async function autosave(next: CreatorProfile) {
    const res = await fetch("/api/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: next }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not save.");
    else {
      setSaved("Draft saved");
      setTimeout(() => setSaved(""), 1400);
    }
  }

  async function publish() {
    await autosave(profile);
    const res = await fetch("/api/me/publish", { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not publish.");
    else {
      setProfile(data.profile);
      setLiveShare(true);
      setShareOpen(true);
    }
  }

  async function upload(file: File, kind: "avatar" | "portfolio") {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Upload failed.");
      return;
    }
    if (kind === "avatar") patch({ photoUrl: data.url });
    else if (data.mediaType === "video") {
      patch({ videos: [...profile.videos, { id: crypto.randomUUID(), mediaType: "video", mediaUrl: data.url, tags: ["ugc"] }] });
    } else {
      patch({ photos: [...profile.photos, { id: crypto.randomUUID(), mediaType: "image", mediaUrl: data.url, tags: ["lookbook"] }] });
    }
  }

  function enquireFor(item: ServiceItem) {
    setPrefill(`I would like to enquire about ${item.name}.`);
    document.getElementById("enquire")?.scrollIntoView({ behavior: "smooth" });
  }

  const show = (key: SectionKey) => editing || sections.includes(key);

  return (
    <div className="cp">
      {profile.isDemo ? (
        <div className="cp-banner">Illustrative example. Mira Solenne and all figures, photos, and videos on demo pages are sample data.</div>
      ) : null}
      <header className="cp-nav">
        <div className="cp-nav-inner">
          <a className="cp-brand" href="/">OneTap Atelier</a>
          <nav className="cp-nav-links">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className={active === item.href.slice(1) ? "is-active" : ""}>
                {item.label}
              </a>
            ))}
          </nav>
          <div style={{ display: "flex", gap: 8, position: "relative" }}>
            {isOwner ? (
              <button className="cp-edit" type="button" onClick={() => setEditing((value) => !value)}>
                {editing ? "Preview" : "Edit profile"}
              </button>
            ) : null}
            <button className="cp-share" type="button" onClick={() => setShareOpen((value) => !value)}>
              Share
            </button>
          </div>
        </div>
        {shareOpen ? <ShareSheet url={shareUrl} title={profile.displayName} onClose={() => { setShareOpen(false); setLiveShare(false); }} /> : null}
      </header>

      {isOwner ? (
        <div className="cp-ownerbar">
          <span>{editing ? saved || "Editing · drafts autosave" : "This is your page"}</span>
          <button className="cp-ghost" type="button" onClick={() => setEditing((value) => !value)}>{editing ? "Preview" : "Edit profile"}</button>
          <a className="cp-ghost" href="/dashboard">Dashboard</a>
          <button className="cp-ghost" type="button" onClick={() => setShareOpen(true)}>Share</button>
          <button className="cp-ghost" type="button" onClick={() => void publish()}>{profile.status === "published" ? "Publish changes" : "Publish"}</button>
          {editing
            ? profile.sectionOrder.map((key, index) => (
                <button
                  key={key}
                  className="cp-ghost"
                  type="button"
                  onClick={() => {
                    const order = [...profile.sectionOrder];
                    const swap = index === 0 ? 1 : index - 1;
                    [order[index], order[swap]] = [order[swap], order[index]];
                    patch({ sectionOrder: order });
                  }}
                >
                  {profile.sectionVisibility[key] === false ? "Show" : "Hide"} {key}
                </button>
              ))
            : null}
        </div>
      ) : null}

      {isOwner ? (
        <nav className="cp-dock" aria-label="Owner actions">
          <button type="button" onClick={() => setEditing((value) => !value)}>{editing ? "Preview" : "Edit"}</button>
          <a href="/dashboard">Home</a>
          <button type="button" onClick={() => setShareOpen(true)}>Share</button>
          <button type="button" onClick={() => void publish()}>Publish</button>
        </nav>
      ) : null}

      {liveShare ? <div className="cp-banner">Your page is live — Share</div> : null}
      {error ? <div className="cp-banner">{error}</div> : null}

      <main className="cp-wrap">
        <section className="cp-hero cp-reveal" id="top">
          <div>
            <p className="cp-kicker">
              {[profile.headline || profile.niches.join(" & "), profile.location].filter(Boolean).join(" · ")}
              {profile.isDemo ? " · Illustrative example" : ""}
            </p>
            <h1>
              {profile.displayName.trim().split(/\s+/).map((part, index) => (
                <span key={`${part}-${index}`}>
                  {index ? <br /> : null}
                  {part}
                </span>
              )) || "Your name"}
            </h1>
            <p className="cp-handle">
              {[profile.handle, (profile.languages || []).join(", ")].filter(Boolean).join(" · ")}
            </p>
            <p className="cp-bio">{profile.intro || profile.bio}</p>
            <div className="cp-actions">
              <a className="cp-solid" href="#enquire">{profile.ctaPrimary || "Work with me"}</a>
              <a className="cp-ghost" href="#reels">{profile.ctaSecondary || "Watch reels"}</a>
            </div>
            <LinkRow links={profile.socials} />
            {editing ? (
              <div className="cp-edit-panel">
                <input value={profile.displayName} onChange={(e) => patch({ displayName: e.target.value })} placeholder="Name" />
                <input value={profile.handle || ""} onChange={(e) => patch({ handle: e.target.value })} placeholder="@handle" />
                <input value={profile.headline || ""} onChange={(e) => patch({ headline: e.target.value })} placeholder="Niche" />
                <input value={profile.location || ""} onChange={(e) => patch({ location: e.target.value })} placeholder="City" />
                <input value={(profile.languages || []).join(", ")} onChange={(e) => patch({ languages: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="Languages" />
                <textarea rows={3} value={profile.intro || ""} onChange={(e) => patch({ intro: e.target.value, bio: e.target.value })} placeholder="Short bio" />
                <input value={profile.ctaPrimary || ""} onChange={(e) => patch({ ctaPrimary: e.target.value })} placeholder="Primary button" />
                <input value={profile.ctaSecondary || ""} onChange={(e) => patch({ ctaSecondary: e.target.value })} placeholder="Secondary button" />
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0], "avatar")} />
                <LinkEditor links={profile.socials} onChange={(socials) => patch({ socials })} />
              </div>
            ) : null}
          </div>
          {profile.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="cp-portrait" src={profile.photoUrl} alt={profile.displayName} />
          ) : editing ? (
            <div className="cp-portrait cp-portrait-empty">Add a profile photo in the fields on the left.</div>
          ) : null}
        </section>

        {stats.length ? (
          <section className="cp-stats cp-reveal">
            {stats.map((metric) => (
              <div key={`${metric.platform}-${metric.key}`}>
                <p className="cp-kicker">{metric.platform || metric.label}</p>
                <p className="cp-stat-v">{metric.value}</p>
                <p className="cp-source">{compactSource(metric)}</p>
              </div>
            ))}
            {editing ? (
              <div className="cp-edit-panel" style={{ gridColumn: "1 / -1" }}>
                {profile.metrics.map((metric, index) => (
                  <div key={`${metric.key}-${index}`}>
                    <input
                      value={metric.value}
                      disabled={metric.source === "verified_connected_account" || metric.source === "public_info"}
                      onChange={(e) =>
                        patch({
                          metrics: profile.metrics.map((item, i) =>
                            i === index ? { ...item, value: e.target.value, source: item.source === "self_reported" ? "self_reported" : item.source } : item,
                          ),
                        })
                      }
                    />
                    <p className="cp-source">{compactSource(metric)}</p>
                  </div>
                ))}
                <button
                  className="cp-ghost"
                  type="button"
                  onClick={() =>
                    patch({
                      metrics: [
                        ...profile.metrics,
                        { platform: "instagram", key: `custom_${Date.now()}`, label: "Followers", value: "", source: "self_reported", asOf: new Date().toISOString().slice(0, 10) },
                      ],
                    })
                  }
                >
                  Add stat
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {show("brands") ? (
          <section className="cp-section cp-reveal">
            <p className="cp-kicker">Selected collaborations{profile.isDemo ? " · Illustrative" : ""}</p>
            <HorizontalRail>
              {profile.brands.map((brand) => (
                <div className="cp-card" key={brand} style={{ flexBasis: "auto" }}>
                  <p className="cp-brand-name">{brand}</p>
                </div>
              ))}
            </HorizontalRail>
            {editing ? (
              <div className="cp-edit-panel">
                <input value={profile.brands.join(", ")} onChange={(e) => patch({ brands: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
              </div>
            ) : null}
          </section>
        ) : null}

        {show("videos") ? (
          <section className="cp-section cp-reveal" id="reels">
            <div className="cp-section-head">
              <div>
                <p className="cp-kicker">03 — Motion & UGC reels</p>
                <h2>Selected Reels</h2>
              </div>
              <div className="cp-filters">
                {["all", "ugc", "sponsored", "beauty", "fashion"].map((item) => (
                  <button key={item} type="button" className={filter === item ? "is-on" : ""} onClick={() => setFilter(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <HorizontalRail>
              {reels.map((item) => (
                <figure className="cp-card reel" key={item.id}>
                  <button className="cp-media" type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    <ReelVideo item={item} />
                    {item.durationSeconds ? <span className="cp-duration">{formatDuration(item.durationSeconds)}</span> : null}
                  </button>
                  <figcaption>
                    {item.title}
                    <br />
                    <span className="cp-source">{[item.caption, workKindLabel(item.workKind)].filter(Boolean).join(" · ")}</span>
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail>
            {editing ? (
              <MediaEditor
                items={profile.videos}
                onChange={(videos) => patch({ videos })}
                onUpload={(file) => void upload(file, "portfolio")}
              />
            ) : null}
          </section>
        ) : null}

        {show("photos") ? (
          <section className="cp-section cp-reveal" id="lookbook">
            <div className="cp-section-head">
              <div>
                <p className="cp-kicker">02 — Editorial stills & campaigns</p>
                <h2>Lookbook & Still Life</h2>
              </div>
              <p className="cp-muted">Click any frame for full-screen view</p>
            </div>
            <HorizontalRail>
              {lookbook.map((item) => (
                <figure className="cp-card" key={item.id}>
                  <button type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.mediaUrl} alt={item.title || ""} loading="lazy" />
                  </button>
                  <figcaption>
                    {item.title}
                    <span className="cp-source"> {item.caption}</span>
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail>
            {editing ? <MediaEditor items={profile.photos} onChange={(photos) => patch({ photos })} onUpload={(file) => void upload(file, "portfolio")} /> : null}
          </section>
        ) : null}

        {show("gallery") ? (
          <section className="cp-section cp-reveal">
            <p className="cp-kicker">Gifted & sample gallery</p>
            <HorizontalRail>
              {gallery.map((item) => (
                <figure className="cp-card" key={item.id}>
                  <button type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    {item.mediaType === "video" ? (
                      <ReelVideo item={item} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.mediaUrl} alt={item.title || ""} loading="lazy" />
                    )}
                  </button>
                  <figcaption>
                    {item.title} <span className="cp-source">{workKindLabel(item.workKind)}</span>
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail>
          </section>
        ) : null}

        {show("capabilities") ? (
          <section className="cp-section cp-reveal">
            <div className="cp-caps">
              <div>
                <p className="cp-kicker">04 — Capabilities</p>
                <h2>What I Create</h2>
                <p className="cp-bio">{profile.capabilities?.intro}</p>
              </div>
              <div className="cp-cap-grid">
                {capabilityLines(profile).map((row) => (
                  <div key={row.label}>
                    <p className="cp-kicker">{row.label}</p>
                    <p>{row.value}</p>
                  </div>
                ))}
              </div>
            </div>
            {editing ? (
              <div className="cp-edit-panel">
                {(["intro", "categories", "lengths", "scripting", "formats", "delivery", "rawFootage"] as const).map((key) => (
                  <input
                    key={key}
                    value={profile.capabilities?.[key] || ""}
                    placeholder={key}
                    onChange={(e) => patch({ capabilities: { ...profile.capabilities, [key]: e.target.value } })}
                  />
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {show("audience") ? (
          <section className="cp-section cp-reveal" id="audience">
            <div className="cp-section-head">
              <div>
                <p className="cp-kicker">05 — Audience & performance</p>
                <h2>Audience & Statistics</h2>
              </div>
              <p className="cp-muted">Every figure displays its source and date.{profile.isDemo ? " All figures are illustrative examples." : ""}</p>
            </div>
            <div className="cp-aud">
              <div>
                <p className="cp-display">Audience</p>
                {(profile.audience?.genderSplit || []).map((item) => (
                  <div className="cp-aud-row" key={item.label}><span className="cp-aud-n">{item.percent}%</span><span>{item.label}</span></div>
                ))}
                {(profile.audience?.ageGroups || []).map((item) => (
                  <div className="cp-aud-row" key={item.range}><span className="cp-aud-n">{item.percent}%</span><span>Ages {item.range}</span></div>
                ))}
                {(profile.audience?.topCountries || []).map((item) => (
                  <div className="cp-aud-row" key={item.name}><span className="cp-aud-n">{item.percent}%</span><span>{item.name}</span></div>
                ))}
                {profile.audience ? <p className="cp-source">{profile.audience.source} · {formatDate(profile.audience.asOf)}</p> : null}
              </div>
              <div>
                <p className="cp-display">Statistics</p>
                {profile.metrics.filter((metric) => !/follower|subscriber/i.test(`${metric.key} ${metric.label}`)).map((metric) => (
                  <div key={`${metric.platform}-${metric.key}`} style={{ marginBottom: 14 }}>
                    <p className="cp-stat-v">{metric.value}</p>
                    <p>{metric.label}</p>
                    <p className="cp-source">{compactSource(metric)}</p>
                  </div>
                ))}
              </div>
              <div>
                <p className="cp-display">Channels</p>
                {stats.map((metric) => (
                  <div key={`ch-${metric.platform}-${metric.key}`} style={{ marginBottom: 14 }}>
                    <p className="cp-stat-v">{metric.value}</p>
                    <p>{metric.label}</p>
                    <p className="cp-source">{compactSource(metric)}</p>
                  </div>
                ))}
              </div>
            </div>
            {editing ? (
              <div className="cp-edit-panel">
                <textarea
                  rows={4}
                  value={JSON.stringify(profile.audience || { source: "self_reported", asOf: new Date().toISOString().slice(0, 10) }, null, 2)}
                  onChange={(e) => {
                    try {
                      patch({ audience: JSON.parse(e.target.value) });
                    } catch {
                      /* keep typing */
                    }
                  }}
                />
              </div>
            ) : null}
          </section>
        ) : null}

        {show("caseStudies") ? (
          <section className="cp-section cp-reveal">
            <p className="cp-kicker">Case studies</p>
            <HorizontalRail>
              {(profile.caseStudies || []).map((item) => (
                <article className="cp-card" key={item.id}>
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" loading="lazy" />
                  ) : null}
                  <h3 className="cp-display" style={{ fontSize: 28, marginTop: 12 }}>{item.brandName}</h3>
                  <p>{item.summary}</p>
                  <p className="cp-source">{item.result}</p>
                </article>
              ))}
            </HorizontalRail>
            {editing ? (
              <div className="cp-edit-panel">
                <button
                  className="cp-ghost"
                  type="button"
                  onClick={() => patch({ caseStudies: [...(profile.caseStudies || []), { id: crypto.randomUUID(), brandName: "Brand", tags: [] }] })}
                >
                  Add case study
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {show("testimonials") ? (
          <section className="cp-section cp-reveal">
            <p className="cp-kicker">Testimonials</p>
            <HorizontalRail>
              {profile.testimonials.map((item) => (
                <blockquote className="cp-card" key={item.id}>
                  <p className="cp-display" style={{ fontSize: 26 }}>“{item.quote}”</p>
                  <p className="cp-source">{[item.authorName, item.authorRole, item.brandName].filter(Boolean).join(" · ")}</p>
                </blockquote>
              ))}
            </HorizontalRail>
            {editing ? (
              <div className="cp-edit-panel">
                <button
                  className="cp-ghost"
                  type="button"
                  onClick={() => patch({ testimonials: [...profile.testimonials, { id: crypto.randomUUID(), quote: "New note" }] })}
                >
                  Add testimonial
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {show("services") ? (
          <section className="cp-section cp-reveal" id="rates">
            <p className="cp-kicker">Deliverables & rates</p>
            <h2>Deliverables and rates</h2>
            {(["ugc", "sponsored", "addon"] as const).map((group) => {
              const rows = profile.services.filter((item) => item.visible !== false && item.rateVisibility !== "hidden" && (item.group || "ugc") === group);
              if (!rows.length) return null;
              return (
                <div key={group}>
                  <p className="cp-display" style={{ fontSize: 28, marginTop: 22 }}>{group === "ugc" ? "UGC Content" : group === "sponsored" ? "Sponsored Posts" : "Add-ons"}</p>
                  <div className="cp-rate-table">
                    {rows.map((item) => (
                      <article className="cp-rate" key={item.id}>
                        <strong>{item.name}</strong>
                        <p className="cp-source">{item.deliverables || item.description}</p>
                        <div>
                          <p>{item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}</p>
                          <button className="cp-ghost" type="button" onClick={() => enquireFor(item)}>Enquire</button>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="cp-rate-mobile">
                    <HorizontalRail>
                      {rows.map((item) => (
                        <article className="cp-card cp-rate" key={item.id} style={{ flexBasis: "86%" }}>
                          <strong>{item.name}</strong>
                          <p className="cp-source">{item.deliverables || item.description}</p>
                          <div>
                            <p>{item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}</p>
                            <button className="cp-ghost" type="button" onClick={() => enquireFor(item)}>Enquire</button>
                          </div>
                        </article>
                      ))}
                    </HorizontalRail>
                  </div>
                </div>
              );
            })}
            {editing ? (
              <div className="cp-edit-panel">
                {profile.services.map((item, index) => (
                  <div key={item.id} style={{ marginBottom: 12 }}>
                    <input value={item.name} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, name: e.target.value } : row) })} />
                    <select value={item.rateVisibility} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, rateVisibility: e.target.value as ServiceItem["rateVisibility"] } : row) })}>
                      <option value="show_price">Show price</option>
                      <option value="on_request">Rates on request</option>
                      <option value="hidden">Hidden</option>
                    </select>
                    <input type="number" value={item.startingPrice ?? ""} onChange={(e) => patch({ services: profile.services.map((row, i) => i === index ? { ...row, startingPrice: e.target.value ? Number(e.target.value) : null } : row) })} />
                  </div>
                ))}
                <button className="cp-ghost" type="button" onClick={() => patch({ services: [...profile.services, { id: crypto.randomUUID(), name: "New deliverable", rateVisibility: "on_request", group: "ugc" }] })}>Add row</button>
              </div>
            ) : null}
          </section>
        ) : null}

        {show("about") ? (
          <section className="cp-section cp-reveal" id="about">
            <div className="cp-enquire">
              {profile.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="cp-portrait" src={profile.photoUrl} alt="" />
              ) : null}
              <div>
                <p className="cp-kicker">08 — About</p>
                <h2>About {name}</h2>
                <p>{profile.about || profile.bio}</p>
              </div>
            </div>
            {editing ? (
              <div className="cp-edit-panel">
                <textarea rows={5} value={profile.about || ""} onChange={(e) => patch({ about: e.target.value })} />
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="cp-section cp-reveal" id="enquire">
          <div className="cp-enquire">
            <div>
              <p className="cp-kicker">09 — Enquire</p>
              <h2>Work with {name}</h2>
              <p className="cp-muted">Usually replies within 2 business days. Direct contact with the creator — no fees or commission. Sending a brief does not confirm a booking.</p>
            </div>
            <EnquiryForm slug={profile.slug} source={source} prefill={prefill} />
          </div>
        </section>
      </main>

      <footer className="cp-footer">
        <div className="cp-wrap cp-footer-grid">
          <div>
            <p className="cp-kicker">More from {name}</p>
            <LinkRow links={profile.socials} tone="dark" />
            {editing ? (
              <div className="cp-edit-panel">
                <input value={profile.footer?.privacyHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, privacyHref: e.target.value } })} placeholder="Privacy URL" />
                <input value={profile.footer?.termsHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, termsHref: e.target.value } })} placeholder="Terms URL" />
                <input value={profile.footer?.reportHref || ""} onChange={(e) => patch({ footer: { ...profile.footer, reportHref: e.target.value } })} placeholder="Report URL" />
              </div>
            ) : null}
            <p className="cp-source" style={{ marginTop: 24 }}>
              Made with OneTap Atelier · Last updated {formatDate(profile.updatedAt) || "—"} ·{" "}
              <a href={profile.footer?.privacyHref || "/privacy"}>Privacy</a> ·{" "}
              <a href={profile.footer?.termsHref || "/terms"}>Terms</a> ·{" "}
              <a href={profile.footer?.reportHref || "mailto:privacy@onetapatelier.com"}>Report</a>
            </p>
            {profile.isDemo ? <p className="cp-source">Illustrative example. Not affiliated with a real creator.</p> : null}
          </div>
          <div className="cp-mono">{profile.displayName.split(" ").map((part) => part[0]).join("")}</div>
        </div>
      </footer>

      {open ? (
        <div className="cp-lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <button className="cp-ghost" type="button" onClick={() => setOpen(null)} style={{ position: "absolute", top: 16, right: 16, background: "#f5f1eb" }}>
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

function ReelVideo({ item }: { item: PortfolioItem }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void node.play().catch(() => undefined);
        else node.pause();
      },
      { threshold: 0.55 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={item.mediaUrl} poster={item.posterUrl} muted playsInline loop preload="none" />;
}

function MediaEditor({
  items,
  onChange,
  onUpload,
}: {
  items: PortfolioItem[];
  onChange: (items: PortfolioItem[]) => void;
  onUpload: (file: File) => void;
}) {
  return (
    <div className="cp-edit-panel">
      <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
      {items.map((item, index) => (
        <div key={item.id} style={{ display: "grid", gap: 6, marginTop: 10 }}>
          <input value={item.title || ""} onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, title: e.target.value } : row))} />
          <input value={item.caption || ""} onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, caption: e.target.value } : row))} />
          <select value={item.workKind || ""} onChange={(e) => onChange(items.map((row, i) => i === index ? { ...row, workKind: (e.target.value || undefined) as PortfolioItem["workKind"] } : row))}>
            <option value="">Tag</option>
            <option value="paid">Paid collaboration</option>
            <option value="gifted">Gifted</option>
            <option value="sample">Sample work</option>
          </select>
          <div className="cp-link-edit-actions">
            <button type="button" onClick={() => {
              if (index === 0) return;
              const next = [...items];
              [next[index - 1], next[index]] = [next[index], next[index - 1]];
              onChange(next);
            }}>Up</button>
            <button type="button" onClick={() => {
              if (index === items.length - 1) return;
              const next = [...items];
              [next[index + 1], next[index]] = [next[index], next[index + 1]];
              onChange(next);
            }}>Down</button>
            <button type="button" onClick={() => onChange(items.filter((_, i) => i !== index))}>Remove</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function EnquiryForm({ slug, source, prefill }: { slug: string; source?: string; prefill: string }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(prefill);

  useEffect(() => {
    if (prefill) setMessage(prefill);
  }, [prefill]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const extra = [
      form.get("deliverables") ? `Deliverables: ${form.get("deliverables")}` : "",
      form.get("deadline") ? `Deadline: ${form.get("deadline")}` : "",
    ].filter(Boolean).join("\n");
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        source,
        brandName: form.get("brandName"),
        workEmail: form.get("workEmail"),
        campaignType: form.get("campaignType"),
        budgetRange: form.get("budgetRange"),
        message: [message, extra].filter(Boolean).join("\n\n"),
        company: form.get("company"),
      }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not send.");
    else setSent(true);
  }

  if (sent) return <p>Brief sent. The creator can reply from the email you entered.</p>;

  return (
    <form className="cp-form" onSubmit={submit}>
      <input name="company" tabIndex={-1} autoComplete="off" style={{ display: "none" }} />
      <label htmlFor="brandName">Brand name</label>
      <input id="brandName" name="brandName" required placeholder="Your brand" />
      <label htmlFor="workEmail">Work email</label>
      <input id="workEmail" name="workEmail" type="email" required placeholder="name@brand.com" />
      <label htmlFor="campaignType">Campaign type</label>
      <select id="campaignType" name="campaignType" defaultValue="ugc">
        <option value="ugc">UGC</option>
        <option value="sponsored">Sponsored post</option>
        <option value="ambassador">Ambassador</option>
        <option value="other">Other</option>
      </select>
      <label htmlFor="message">Message</label>
      <textarea id="message" name="message" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Brief, deliverables, timeline, and usage rights" />
      <details>
        <summary className="cp-kicker">More details (optional)</summary>
        <label htmlFor="budgetRange">Budget</label>
        <select id="budgetRange" name="budgetRange" defaultValue="not_sure">
          <option value="under_500">Under $500</option>
          <option value="500_999">$500–$999</option>
          <option value="1000_2499">$1,000–$2,499</option>
          <option value="2500_plus">$2,500+</option>
          <option value="not_sure">Not sure yet</option>
        </select>
        <label htmlFor="deliverables">Deliverables</label>
        <input id="deliverables" name="deliverables" />
        <label htmlFor="deadline">Deadline</label>
        <input id="deadline" name="deadline" type="date" />
      </details>
      <div className="field-error">{error}</div>
      <button className="cp-solid" type="submit" style={{ marginTop: 16 }}>Send enquiry</button>
    </form>
  );
}
