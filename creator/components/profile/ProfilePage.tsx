"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  capabilityLines,
  firstName,
  formatDate,
  formatDuration,
  formatPrice,
  galleryItems,
  lookbookPhotos,
  publicSections,
  visibleReels,
  workKindLabel,
} from "@/lib/format";
import type { CreatorProfile, PortfolioItem, SectionKey, ServiceItem } from "@/lib/types";
import Toast from "@/components/Toast";
import EditorialImage from "@/components/EditorialImage";
import EditChip from "./EditChip";
import HorizontalRail from "./HorizontalRail";
import LinkRow from "./LinkRow";
import SectionEditor, { type EditorKey } from "./SectionEditor";
import ShareSheet from "./ShareSheet";
import Sheet from "./Sheet";

const NAV: { key: string; href: string; label: string }[] = [
  { key: "videos", href: "#reels", label: "Reels" },
  { key: "photos", href: "#lookbook", label: "Lookbook" },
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
  const touchX = useRef<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState("reels");
  const [prefill, setPrefill] = useState("");
  const [sheet, setSheet] = useState<EditorKey | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const saveTimer = useRef<number | null>(null);
  const sections = useMemo(() => publicSections(profile), [profile]);
  const reels = visibleReels(profile).filter((item) => {
    if (filter === "all") return true;
    if (filter === "ugc") return item.tags.includes("ugc") || !item.tags.includes("sponsored");
    if (filter === "sponsored") return item.workKind === "paid" || item.tags.includes("sponsored");
    return item.tags.includes(filter) || (item.category || "").toLowerCase() === filter;
  });
  const lookbook = lookbookPhotos(profile);
  const gallery = galleryItems(profile);
  const lightboxItems = [...visibleReels(profile), ...lookbook, ...gallery].filter(
    (item, index, list) => list.findIndex((row) => row.id === item.id) === index,
  );
  const [shareOrigin, setShareOrigin] = useState(shareBase);
  useEffect(() => {
    setShareOrigin(window.location.origin);
  }, []);
  const shareUrl = `${shareOrigin}/${profile.slug}?src=share`;
  const name = firstName(profile.displayName);

  useEffect(() => {
    setProfile(initial);
  }, [initial]);

  function stepLightbox(dir: -1 | 1) {
    if (!open || !lightboxItems.length) return;
    const index = lightboxItems.findIndex((item) => item.id === open.id);
    const next = lightboxItems[(index + dir + lightboxItems.length) % lightboxItems.length];
    if (next) setOpen(next);
  }

  useEffect(() => {
    const ids = ["reels", "lookbook", "rates", "enquire"];
    function onScroll() {
      const nav = document.querySelector(".cp-nav");
      const mark = (nav?.getBoundingClientRect().bottom || 68) + 28;
      let current = ids[0];
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= mark) current = id;
      }
      setActive(current);
    }
    onScroll();
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [sections]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        setShareOpen(false);
      }
      if (event.key === "ArrowRight") stepLightbox(1);
      if (event.key === "ArrowLeft") stepLightbox(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, lightboxItems]);

  function patch(partial: Partial<CreatorProfile>) {
    setProfile((current) => {
      const next = { ...current, ...partial, hasUnpublishedChanges: current.status === "published" ? true : current.hasUnpublishedChanges };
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
    setSaved("Saving…");
    const res = await fetch("/api/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: next }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not save.");
    else {
      setProfile(data.profile || next);
      setSaved(next.status === "published" ? "Saved" : "Saved");
      setToast("Draft saved");
      setTimeout(() => { setSaved(""); setToast(""); }, 1600);
    }
  }

  async function unpublish() {
    if (!window.confirm("Hide your page? Brands with the link will see it as private.")) return;
    const res = await fetch("/api/me/unpublish", { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Could not hide the page.");
    else {
      setProfile(data.profile);
      setSaved("Saved");
      setToast("Page hidden");
      window.setTimeout(() => setToast(""), 2500);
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
      setSaved("Published");
      setToast("Published");
      window.setTimeout(() => setToast(""), 2500);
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
    <div className={isOwner ? "cp is-owner" : "cp"}>
      {profile.isDemo ? (
        <div className="cp-banner">Illustrative example. Mira Solenne and all figures, photos, and videos on demo pages are sample data.</div>
      ) : null}
      <header className="cp-nav">
        <div className="cp-nav-inner">
          <a className="cp-brand" href="/">OneTap Atelier</a>
          <nav className="cp-nav-links">
            {NAV.filter((item) => item.key === "enquire" || editing || sections.includes(item.key as "videos" | "photos" | "services")).map((item) => (
              <a key={item.href} href={item.href} className={active === item.href.slice(1) ? "is-active" : ""}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="cp-nav-actions" style={{ display: "flex", gap: 8, position: "relative" }}>
            {isOwner ? (
              <div className="header-auth-wide">
                <a className="cp-edit" href={`/${profile.slug}`}>My page</a>
                <a className="cp-edit" href={`/${profile.slug}?edit=1`}>Edit</a>
                {editing ? (
                  <button className="cp-edit" type="button" onClick={() => setEditing(false)}>Preview</button>
                ) : null}
                <a className="cp-edit" href="/dashboard">Dashboard</a>
                <button className="cp-edit" type="button" onClick={() => void fetch("/api/auth/logout", { method: "POST" }).then(() => { window.location.href = "/"; })}>Log out</button>
              </div>
            ) : null}
            {isOwner ? <button className="cp-share header-menu-btn" type="button" onClick={() => setMenuOpen(true)}>Menu</button> : null}
            <button className="cp-share" type="button" onClick={() => setShareOpen((value) => !value)}>
              Share
            </button>
          </div>
        </div>
        {shareOpen ? <ShareSheet url={shareUrl} title={profile.displayName} onClose={() => { setShareOpen(false); setLiveShare(false); }} /> : null}
      </header>
      {menuOpen ? (
        <div className="auth-scrim" onClick={() => setMenuOpen(false)}>
          <div className="auth-sheet" role="dialog" aria-label="Account" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="account-menu">
              <a href={`/${profile.slug}`}>My page</a>
              <a href={`/${profile.slug}?edit=1`}>Edit</a>
              <a href="/dashboard">Dashboard</a>
              <button type="button" onClick={() => { setMenuOpen(false); setShareOpen(true); }}>Share</button>
              <button type="button" onClick={() => void fetch("/api/auth/logout", { method: "POST" }).then(() => { window.location.href = "/"; })}>Log out</button>
              <button type="button" onClick={() => setMenuOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      ) : null}

      {isOwner ? (
        <div className="cp-ownerbar">
          <span className="status-chip">{statusLabel(profile)}</span>
          <span className="save-pill">{saved || "Saved"}</span>
          <button className="cp-ghost" type="button" onClick={() => setEditing((value) => !value)}>{editing ? "Preview" : "Edit"}</button>
        </div>
      ) : null}

      {isOwner && !sheet && !shareOpen ? (
        <nav className="cp-dock" aria-label="Owner actions">
          <button type="button" onClick={() => setEditing((value) => !value)}>{editing ? "Preview" : "Edit"}</button>
          <button type="button" onClick={() => setShareOpen(true)}>Share</button>
          <button type="button" onClick={() => void publish()}>{publishLabel(profile)}</button>
          {profile.status === "published" ? <button type="button" onClick={() => void unpublish()}>Unpublish</button> : null}
          <span className="dock-save">{saved || statusLabel(profile)}</span>
        </nav>
      ) : null}
      <Toast message={toast} />

      {liveShare ? <div className="cp-banner">Your page is live — Share</div> : null}
      {error ? <div className="cp-banner">{error}</div> : null}

      <section className="cp-hero" id="top">
        {profile.photoUrl || editing ? (
          <div className={`cp-hero-photo${profile.photoUrl ? "" : " is-empty"}`}>
            {profile.photoUrl ? (
              <EditorialImage src={profile.photoUrl} alt={profile.displayName} priority sizes="100vw" fit="auto" />
            ) : (
              <button className="cp-portrait-empty" type="button" onClick={() => setSheet("hero")}>
                <span>Portrait</span>
                Add a profile photo
              </button>
            )}
          </div>
        ) : null}
        <div className="cp-wrap cp-hero-copy">
          <h1>
            {profile.displayName.trim().split(/\s+/).map((part, index) => (
              <span key={`${part}-${index}`}>
                {index ? <br /> : null}
                {part}
              </span>
            )) || "Your name"}
          </h1>
          <p className="cp-handle">
            {[profile.headline || profile.niches.join(" & "), profile.location, profile.handle, (profile.languages || []).join(", ")].filter(Boolean).join(" · ")}
            {profile.isDemo ? " · Illustrative example" : ""}
          </p>
          <p className="cp-bio">{profile.intro || profile.bio}</p>
          <div className="cp-actions">
            <a className="cp-text-link" href="#enquire">{profile.ctaPrimary || "Work with me"}</a>
            {visibleReels(profile).length ? (
              <a className="cp-text-link" href="#reels">{profile.ctaSecondary || "Watch reels"}</a>
            ) : null}
          </div>
          <LinkRow links={profile.socials} />
          {editing ? <EditChip label="Edit profile" onClick={() => setSheet("hero")} /> : null}
        </div>
      </section>

      <main className="cp-wrap">
        {show("brands") && (editing || profile.brands.length) ? (
          <section className="cp-section ">
            <h2>Selected collaborations{profile.isDemo ? " · Illustrative" : ""}</h2>
            {profile.brands.length ? <HorizontalRail>
              {profile.brands.map((brand) => (
                <div className="cp-card" key={brand} style={{ flexBasis: "auto" }}>
                  <p className="cp-brand-name">{brand}</p>
                </div>
              ))}
            </HorizontalRail> : <p className="empty-copy">Add collaborations</p>}
            {editing ? <EditChip label="Edit collaborations" onClick={() => setSheet("brands")} /> : null}
          </section>
        ) : null}

        {show("videos") && (editing || reels.length) ? (
          <section className="cp-section " id="reels">
            <div className="cp-section-head">
              <div>
                <h2>Selected Reels</h2>
              </div>
              <div className="cp-filters">
                {["all", "ugc", "sponsored", "beauty", "fashion"].map((item) => (
                  <button key={item} type="button" className={filter === item ? "is-on" : ""} onClick={() => setFilter(item)}>
                    {item === "ugc" ? "UGC" : item}
                  </button>
                ))}
              </div>
            </div>
            {reels.length ? <HorizontalRail>
              {reels.map((item) => (
                <figure className="cp-card reel" key={item.id}>
                  <button className="cp-media" type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    <ReelVideo item={item} />
                    {item.durationSeconds ? <span className="cp-duration">{formatDuration(item.durationSeconds)}</span> : null}
                  </button>
                  <figcaption>
                    <span className="caption-clamp">{item.caption || item.title}</span>
                    {workKindLabel(item.workKind) ? <span className="cp-source">{workKindLabel(item.workKind)}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail> : <p className="empty-copy">Add reels</p>}
            {editing ? <EditChip label="Edit reels" onClick={() => setSheet("videos")} /> : null}
          </section>
        ) : null}

        {show("photos") && (editing || lookbook.length) ? (
          <section className="cp-section " id="lookbook">
            <div className="cp-section-head">
              <div>
                <h2>Lookbook & Still Life</h2>
              </div>
            </div>
            {lookbook.length ? <HorizontalRail>
              {lookbook.map((item) => (
                <figure className="cp-card" key={item.id}>
                  <button type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    <EditorialImage src={item.mediaUrl} alt={item.title || ""} sizes="(min-width: 760px) 28vw, 72vw" />
                  </button>
                  <figcaption>
                    <span className="caption-clamp">{item.caption || item.title}</span>
                    {workKindLabel(item.workKind) ? <span className="cp-source">{workKindLabel(item.workKind)}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail> : <p className="empty-copy">Add lookbook photos</p>}
            {editing ? <EditChip label="Edit lookbook" onClick={() => setSheet("photos")} /> : null}
          </section>
        ) : null}

        {show("gallery") && (editing || gallery.length) ? (
          <section className="cp-section ">
            <h2>Gifted & sample gallery</h2>
            {editing ? <EditChip label="Edit gallery" onClick={() => setSheet("photos")} /> : null}
            {gallery.length ? <HorizontalRail>
              {gallery.map((item) => (
                <figure className="cp-card" key={item.id}>
                  <button type="button" onClick={() => setOpen(item)} style={{ border: 0, padding: 0, background: "none", width: "100%" }}>
                    {item.mediaType === "video" ? (
                      <ReelVideo item={item} />
                    ) : (
                      <EditorialImage src={item.mediaUrl} alt={item.title || ""} sizes="(min-width: 760px) 28vw, 72vw" />
                    )}
                  </button>
                  <figcaption>
                    <span className="caption-clamp">{item.caption || item.title}</span>
                    {workKindLabel(item.workKind) ? <span className="cp-source">{workKindLabel(item.workKind)}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </HorizontalRail> : <p className="empty-copy">Add gifted or sample work</p>}
          </section>
        ) : null}

        {show("capabilities") && (editing || capabilityLines(profile).length || profile.capabilities?.intro) ? (
          <section className="cp-section ">
            <div className="cp-caps">
              <div>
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
            {editing ? <EditChip label="Edit capabilities" onClick={() => setSheet("capabilities")} /> : null}
          </section>
        ) : null}

        {show("caseStudies") ? (
          <section className="cp-section ">
            <h2>Case studies</h2>
            <HorizontalRail>
              {(profile.caseStudies || []).map((item) => (
                <article className="cp-card" key={item.id}>
                  {item.imageUrl ? (
                    <EditorialImage src={item.imageUrl} alt="" sizes="(min-width: 760px) 28vw, 72vw" />
                  ) : null}
                  <h3 className="cp-display" style={{ fontSize: 28, marginTop: 12 }}>{item.brandName}</h3>
                  <p>{item.summary}</p>
                  <p className="cp-source">{item.result}</p>
                </article>
              ))}
            </HorizontalRail>
            {editing ? <EditChip label="Edit case studies" onClick={() => setSheet("stories")} /> : null}
          </section>
        ) : null}

        {show("testimonials") ? (
          <section className="cp-section ">
            <h2>Testimonials</h2>
            <HorizontalRail>
              {profile.testimonials.map((item) => (
                <blockquote className="cp-card" key={item.id}>
                  <p className="cp-display" style={{ fontSize: 26 }}>“{item.quote}”</p>
                  <p className="cp-source">{[item.authorName, item.authorRole, item.brandName].filter(Boolean).join(" · ")}</p>
                </blockquote>
              ))}
            </HorizontalRail>
            {editing ? <EditChip label="Edit testimonials" onClick={() => setSheet("stories")} /> : null}
          </section>
        ) : null}

        {show("services") ? (
          <section className="cp-section " id="rates">
            <h2>Deliverables and rates</h2>
            {profile.ratesHidden ? (
              <p className="cp-muted">Rates on request. <a className="cp-text-link" href="#enquire">Enquire</a></p>
            ) : null}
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
                        <p className="cp-source">{[item.format, item.description || item.deliverables, item.usageRights, item.turnaround].filter(Boolean).join(" · ")}</p>
                        <div>
                          <p>{!profile.ratesHidden && item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}</p>
                          <button className="cp-text-link" type="button" onClick={() => enquireFor(item)}>Enquire</button>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="cp-rate-mobile">
                    {rows.map((item) => (
                      <article className="cp-rate" key={item.id}>
                        <strong>{item.name}</strong>
                        <p className="cp-source">{[item.format, item.description || item.deliverables, item.usageRights, item.turnaround].filter(Boolean).join(" · ")}</p>
                        <div className="cp-rate-foot">
                          <p>{!profile.ratesHidden && item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}</p>
                          <button className="cp-text-link" type="button" onClick={() => enquireFor(item)}>Enquire</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
            {editing ? <EditChip label="Edit rates" onClick={() => setSheet("services")} /> : null}
          </section>
        ) : null}

        {show("about") ? (
          <section className="cp-section " id="about">
            <div className="cp-enquire">
              {profile.photoUrl ? (
                <span className="cp-portrait">
                  <EditorialImage src={profile.photoUrl} alt="" sizes="(min-width: 900px) 320px, 100vw" />
                </span>
              ) : null}
              <div>
                <h2>About {name}</h2>
                <p>{profile.about || profile.bio}</p>
              </div>
            </div>
            {editing ? <EditChip label="Edit about" onClick={() => setSheet("about")} /> : null}
          </section>
        ) : null}

        <section className="cp-section " id="enquire">
          <div className="cp-enquire">
            <div>
              <h2>Work with {name}</h2>
              <p className="cp-muted">Usually replies within 2 business days. Direct contact with the creator — no fees or commission. Sending a brief does not confirm a booking.</p>
            </div>
            <EnquiryForm slug={profile.slug} source={source} prefill={prefill} name={profile.displayName} />
          </div>
        </section>
      </main>

      <footer className="cp-footer">
        <div className="cp-wrap cp-footer-grid">
          <div>
            <LinkRow links={profile.socials} tone="dark" />
            {editing ? <EditChip label="Edit footer" onClick={() => setSheet("footer")} /> : null}
            <p className="cp-source" style={{ marginTop: 24 }}>
              Made with OneTap Atelier · Last updated {formatDate(profile.updatedAt) || "—"}
            </p>
            <p className="cp-footer-links">
              <a href={profile.footer?.privacyHref || "/privacy"}>Privacy</a>
              <a href={profile.footer?.termsHref || "/terms"}>Terms</a>
              <a href={profile.footer?.reportHref || "mailto:privacy@onetapatelier.com"}>Report</a>
            </p>
            {profile.isDemo ? <p className="cp-source">Illustrative example. Not affiliated with a real creator.</p> : null}
          </div>
          <div className="cp-mono">{profile.displayName.split(" ").map((part) => part[0]).join("")}</div>
        </div>
      </footer>

      {open ? (
        <div
          className="cp-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(null)}
          onTouchStart={(event) => { touchX.current = event.changedTouches[0]?.clientX ?? null; }}
          onTouchEnd={(event) => {
            const start = touchX.current;
            const end = event.changedTouches[0]?.clientX;
            touchX.current = null;
            if (start == null || end == null) return;
            if (end - start > 40) stepLightbox(-1);
            if (start - end > 40) stepLightbox(1);
          }}
        >
          <button className="cp-lightbox-close" type="button" onClick={() => setOpen(null)}>
            Close
          </button>
          <button className="cp-lightbox-nav prev" type="button" onClick={(event) => { event.stopPropagation(); stepLightbox(-1); }}>Prev</button>
          {open.mediaType === "video" && /\.(mp4|webm|mov)(\?|$)/i.test(open.mediaUrl) ? (
            <video src={open.mediaUrl} controls autoPlay playsInline poster={open.posterUrl} onClick={(event) => event.stopPropagation()} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={open.mediaUrl} alt={open.title || ""} onClick={(event) => event.stopPropagation()} />
          )}
          <button className="cp-lightbox-nav next" type="button" onClick={(event) => { event.stopPropagation(); stepLightbox(1); }}>Next</button>
        </div>
      ) : null}

      <Sheet title="Edit section" open={Boolean(sheet)} onClose={() => setSheet(null)}>
        {sheet ? <SectionEditor section={sheet} profile={profile} patch={patch} upload={(file, kind) => void upload(file, kind)} /> : null}
      </Sheet>
    </div>
  );
}

function statusLabel(profile: CreatorProfile): string {
  if (profile.status === "unpublished") return "Draft";
  if (profile.status === "published" && profile.hasUnpublishedChanges) return "Unpublished changes";
  if (profile.status === "published") return "Published";
  return "Draft";
}

function publishLabel(profile: CreatorProfile): string {
  if (profile.status === "published" && !profile.hasUnpublishedChanges) return "Published";
  if (profile.status === "published") return "Update";
  return "Publish";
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
  if (!/\.(mp4|webm|mov)(\?|$)/i.test(item.mediaUrl)) {
    return <EditorialImage src={item.posterUrl || item.mediaUrl} alt={item.title || ""} sizes="(min-width: 760px) 28vw, 72vw" />;
  }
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

function EnquiryForm({ slug, source, prefill, name }: { slug: string; source?: string; prefill: string; name: string }) {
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

  if (sent) return <p>Thank you. Your brief has been sent to {name}.</p>;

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
        <summary>More details</summary>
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
