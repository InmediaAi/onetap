"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, Link as LinkIcon } from "lucide-react";
import PackagesAdmin from "@/components/admin/PackagesAdmin";
import PromptsAdmin from "@/components/admin/PromptsAdmin";
import CampaignLinks from "@/components/admin/CampaignLinks";
import PartnerLeadsAdmin from "@/components/admin/PartnerLeadsAdmin";
import PartnerShowcaseAdmin from "@/components/admin/PartnerShowcaseAdmin";
import HomeModulesAdmin from "@/components/admin/HomeModulesAdmin";
import OccasionTilesAdmin from "@/components/admin/OccasionTilesAdmin";
import GuidesAdmin from "@/components/admin/GuidesAdmin";
import HouseTilesAdmin from "@/components/admin/HouseTilesAdmin";
import TryonShowcaseAdmin from "@/components/admin/TryonShowcaseAdmin";
import ReelShowcaseAdmin from "@/components/admin/ReelShowcaseAdmin";
import OnboardingReelsAdmin from "@/components/admin/OnboardingReelsAdmin";
import CampaignManager from "@/components/admin/CampaignManager";
import { useToast } from "@/components/admin/Toast";
import { adminFetch, setAdminFallbackPassword } from "@/lib/admin/client";
import { signInWithProvider, signOut } from "@/lib/auth/client";
import { formatPrice, type Product } from "@/lib/data/products";
import { campaignUrl } from "@/lib/data/links";
import {
  CURRENCIES,
  PRODUCT_CATEGORIES,
  PRODUCT_STYLES,
  COLOURS,
  OCCASIONS,
} from "@/lib/data/vocab";

const MAX_IMAGES = 6;

interface Draft {
  brand: string;
  name: string;
  priceAmount: string;
  currency: string;
  images: string[];
  sourceUrl: string;
  buyUrl: string;
  description: string;
  stylistNote: string;
  category: string;
  style: string[];
  colours: string[];
  occasions: string[];
  dropDate: string;
  oneTapScore: number;
  campaignOnly: boolean;
}

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY: Draft = {
  brand: "",
  name: "",
  priceAmount: "",
  currency: "USD",
  images: [],
  sourceUrl: "",
  buyUrl: "",
  description: "",
  stylistNote: "",
  category: "",
  style: [],
  colours: [],
  occasions: [],
  dropDate: today(),
  oneTapScore: 70,
  campaignOnly: false,
};

export default function AdminPage() {
  const toast = useToast();

  // Copy a product's shareable campaign landing-page URL (for marketing emails).
  const copyCampaignLink = (p: Product) => {
    const url = campaignUrl(p, typeof window !== "undefined" ? window.location.origin : undefined);
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success("Campaign link copied"))
      .catch(() => toast.error("Couldn’t copy - copy it manually."));
  };

  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<"allowlist" | "password-fallback" | "disabled">("allowlist");
  const [authErr, setAuthErr] = useState("");
  const [signedInBlocked, setSignedInBlocked] = useState(false);
  const [tab, setTab] = useState<
    "pieces" | "packages" | "campaigns" | "prompts" | "partners" | "home" | "guides"
  >("pieces");

  const [url, setUrl] = useState("");
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [hasDraft, setHasDraft] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [recent, setRecent] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState(""); // "" = all categories
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const loadRecent = useCallback(async () => {
    try {
      const res = await adminFetch("/api/admin/products");
      if (res.ok) setRecent((await res.json()).products ?? []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/auth")
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && data?.ok) {
          setAuthed(true);
          setAuthMode(data.mode === "password-fallback" ? "password-fallback" : "allowlist");
        } else if (data?.mode === "password-fallback") {
          setAuthMode("password-fallback");
        } else if (res.status === 403) {
          setAuthMode("allowlist");
          setSignedInBlocked(true);
          setAuthErr(data?.error || "This account is not on the admin allowlist.");
        } else if (res.status === 503) {
          setAuthMode("disabled");
          setAuthErr(data?.error || "Admin is not configured.");
        } else {
          setAuthMode("allowlist");
        }
      })
      .catch(() => active && setAuthErr("Could not check admin access."))
      .finally(() => active && setAuthReady(true));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authed) loadRecent();
  }, [authed, loadRecent]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAdminFallbackPassword(password);
      setAuthed(true);
      toast.success("Signed in.");
    } else {
      const msg = (await res.json().catch(() => ({})))?.error || "Incorrect password";
      setAuthErr(msg);
      toast.error(msg);
    }
  }

  async function signInAdmin(provider: "google" | "apple") {
    setAuthErr("");
    try {
      await signInWithProvider(provider, "/admin");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Sign-in failed";
      setAuthErr(msg);
      toast.error(msg);
    }
  }

  function startBlank() {
    setDraft({ ...EMPTY, dropDate: today() });
    setHasDraft(true);
    setEditingId(null);
    setStatus("");
  }

  /** Load an existing piece into the form for editing (id stays stable). */
  function loadForEdit(p: Product) {
    setDraft({
      brand: p.brand,
      name: p.name,
      priceAmount: p.price?.amount ? String(p.price.amount) : "",
      currency: p.price?.currency || "USD",
      images: p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [],
      sourceUrl: "",
      buyUrl: p.buyUrl ?? "",
      description: p.description ?? "",
      stylistNote: p.stylistNote ?? "",
      category: p.category ?? "",
      style: p.style ?? [],
      colours: p.colours ?? [],
      occasions: p.occasions ?? [],
      dropDate: p.droppedAt ?? today(),
      oneTapScore: p.oneTapScore ?? 70,
      campaignOnly: Boolean(p.campaignOnly),
    });
    setHasDraft(true);
    setEditingId(p.id);
    setStatus(`Editing “${p.brand} - ${p.name}”.`);
    setUrl("");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Delete a piece (after one inline confirmation). */
  async function deleteProduct(p: Product) {
    try {
      const res = await adminFetch("/api/admin/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error || "Could not remove this piece.");
        return;
      }
      setRecent((r) => r.filter((x) => x.id !== p.id));
      setPendingDelete(null);
      if (editingId === p.id) {
        // The piece being edited was removed - clear the form.
        setDraft({ ...EMPTY, dropDate: today() });
        setHasDraft(false);
        setEditingId(null);
        setStatus("");
      }
      toast.success(`Removed “${p.brand} - ${p.name}”.`);
    } catch {
      toast.error("Could not remove this piece.");
    }
  }

  async function fetchFromUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setBusy(true);
    setStatus("Reading the page…");
    try {
      const res = await adminFetch("/api/admin/scrape-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || "Could not read that URL.";
        setStatus(msg);
        toast.error(msg);
        return;
      }
      const p = data.product ?? {};
      setDraft({
        ...EMPTY,
        dropDate: today(),
        brand: p.brand ?? "",
        name: p.name ?? "",
        images: p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [],
        sourceUrl: p.sourceUrl ?? "",
        buyUrl: p.sourceUrl ?? "", // the scraped product page is the purchase link
        priceAmount: p.priceAmount != null ? String(p.priceAmount) : "",
        currency: p.currency || "USD",
        category: p.category ?? "", // best-effort guess; admin confirms
        colours: Array.isArray(p.colours) ? p.colours : [],
      });
      setHasDraft(true);
      setEditingId(null);
      if (data.blocked) {
        setStatus("That site blocked automated reading - fill the fields in manually.");
        toast.error("That site blocked automated reading - fill the fields in manually.");
      } else if (data.partial) {
        setStatus("Some fields couldn’t be detected - review and complete them.");
        toast.success("Some fields couldn’t be detected - review and complete them.");
      } else {
        setStatus("Details extracted - review, then save.");
        toast.success("Details extracted - review, then save.");
      }
    } catch {
      setStatus("Something went wrong reading that URL.");
      toast.error("Something went wrong reading that URL.");
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("Saving…");
    try {
      const res = await adminFetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editId: editingId ?? undefined, ...draft }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || "Save failed.";
        setStatus(msg);
        toast.error(msg);
        return;
      }
      const msg = `${editingId ? "Updated" : "Added"} “${data.product.brand} - ${data.product.name}”.`;
      setStatus(msg);
      toast.success(msg);
      if (Array.isArray(data.failed) && data.failed.length > 0) {
        toast.error(
          `${data.failed.length} image(s) couldn’t be captured - kept the original link(s). Try-on may fail for those.`,
        );
      }
      setDraft({ ...EMPTY, dropDate: today() });
      setHasDraft(false);
      setEditingId(null);
      setUrl("");
      loadRecent();
    } catch {
      setStatus("Save failed.");
      toast.error("Save failed.");
    } finally {
      setBusy(false);
    }
  }

  const set =
    (k: keyof Draft) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setDraft((d) => ({ ...d, [k]: e.target.value }));

  const toggle = (k: "colours" | "occasions" | "style", v: string) =>
    setDraft((d) => ({
      ...d,
      [k]: d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v],
    }));

  const setImage = (i: number, v: string) =>
    setDraft((d) => ({ ...d, images: d.images.map((x, j) => (j === i ? v : x)) }));
  const addImage = () =>
    setDraft((d) => (d.images.length >= MAX_IMAGES ? d : { ...d, images: [...d.images, ""] }));
  const removeImage = (i: number) =>
    setDraft((d) => ({ ...d, images: d.images.filter((_, j) => j !== i) }));

  // Manual upload - the guaranteed fallback for images a retailer CDN blocks.
  // Reads each file as a data URL, stores it in our bucket, appends the URL.
  async function uploadImageFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    let slots = MAX_IMAGES - draft.images.filter(Boolean).length;
    try {
      for (const file of Array.from(files)) {
        if (slots <= 0) {
          toast.error(`Up to ${MAX_IMAGES} images.`);
          break;
        }
        const dataUrl: string = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result as string);
          r.onerror = rej;
          r.readAsDataURL(file);
        });
        const resp = await adminFetch("/api/admin/upload-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl }),
        });
        const d = await resp.json().catch(() => ({}));
        if (!resp.ok || !d?.url) {
          toast.error(d?.error || `Could not upload ${file.name}.`);
          continue;
        }
        // Drop into the first empty slot, else append (respecting the cap).
        setDraft((dr) => {
          const imgs = [...dr.images];
          const empty = imgs.findIndex((x) => !x);
          if (empty >= 0) imgs[empty] = d.url;
          else if (imgs.length < MAX_IMAGES) imgs.push(d.url);
          return { ...dr, images: imgs };
        });
        slots--;
      }
    } finally {
      setUploading(false);
    }
  }

  if (!authReady) {
    return (
      <main className="admin-wrap admin-shell">
        <p className="eyebrow">OneTap Atelier - Atelier Desk</p>
        <h1 className="admin-title">Admin</h1>
        <p className="admin-hint">Checking access…</p>
      </main>
    );
  }

  if (!authed) {
    return (
      <main className="admin-wrap admin-shell">
        <p className="eyebrow">OneTap Atelier - Atelier Desk</p>
        <h1 className="admin-title">Admin</h1>
        {authMode === "password-fallback" ? (
          <form className="admin-card admin-gate" onSubmit={authenticate}>
            <p className="admin-hint">
              Temporary password fallback is active because ADMIN_EMAILS is unset.
              Set ADMIN_EMAILS and sign in with an allowlisted account.
            </p>
            <label className="admin-label">Password</label>
            <input
              type="password"
              className="admin-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            {authErr && <p className="admin-err">{authErr}</p>}
            <button type="submit" className="btn-line admin-btn">Enter</button>
          </form>
        ) : (
          <div className="admin-card admin-gate">
            <p className="admin-hint">
              Sign in with an allowlisted admin account to continue.
            </p>
            {authErr && <p className="admin-err">{authErr}</p>}
            {signedInBlocked ? (
              <button
                type="button"
                className="btn-line admin-btn"
                onClick={() => {
                  void signOut().then(() => window.location.reload());
                }}
              >
                Sign out
              </button>
            ) : (
              <>
                <button type="button" className="btn-line admin-btn" onClick={() => void signInAdmin("google")}>
                  Continue with Google
                </button>
                <button type="button" className="btn-line admin-btn" onClick={() => void signInAdmin("apple")}>
                  Continue with Apple
                </button>
              </>
            )}
          </div>
        )}
      </main>
    );
  }

  // Curator pieces vs campaign pieces (FIFA jerseys etc. are hidden from Curator).
  const curatorItems = recent.filter((p) => !p.campaignOnly);
  const campaignItems = recent.filter((p) => p.campaignOnly);
  const catCounts: Record<string, number> = {};
  for (const p of curatorItems) {
    if (p.category) catCounts[p.category] = (catCounts[p.category] ?? 0) + 1;
  }
  // Combobox suggestions: the seed list + every category already in use, so a
  // newly-added one (e.g. "Coats & Jackets") becomes reusable next time.
  const categoryOptions = [
    ...new Set([
      ...PRODUCT_CATEGORIES,
      ...recent.map((p) => p.category).filter((c): c is string => Boolean(c)),
    ]),
  ].sort((a, b) => a.localeCompare(b));
  // Filter options for the Curator-pieces list - only categories actually present.
  const catOptions = Object.keys(catCounts).sort((a, b) => a.localeCompare(b));
  const shownCurator = catFilter
    ? curatorItems.filter((p) => p.category === catFilter)
    : curatorItems;

  // One list row - click to edit; the action cell deletes (with confirm).
  const pieceRow = (p: Product) => (
    <li
      key={p.id}
      className={"admin-recent-row" + (editingId === p.id ? " on" : "")}
      onClick={() => loadForEdit(p)}
      role="button"
    >
      <span className="admin-recent-brand">{p.brand}</span>
      <span className="admin-recent-name">{p.name}</span>
      <span className="admin-recent-cat">{p.category || "-"}</span>
      <span className="admin-recent-price">{formatPrice(p.price)}</span>
      <span className="admin-recent-act" onClick={(e) => e.stopPropagation()}>
        {pendingDelete === p.id ? (
          <>
            <button className="admin-del-confirm" onClick={() => deleteProduct(p)}>
              Delete
            </button>
            <button className="admin-del-cancel" onClick={() => setPendingDelete(null)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              className="admin-recent-copy"
              onClick={() => copyCampaignLink(p)}
              aria-label="Copy campaign link"
              title="Copy campaign link"
            >
              <LinkIcon size={14} strokeWidth={1.6} /> Copy link
            </button>
            <button
              className="admin-recent-del"
              onClick={() => setPendingDelete(p.id)}
              aria-label="Delete piece"
              title="Delete"
            >
              <Trash2 size={15} strokeWidth={1.6} />
            </button>
          </>
        )}
      </span>
    </li>
  );

  return (
    <main className="admin-wrap admin-shell">
      <div className="admin-head">
        <div>
          <p className="eyebrow">OneTap Atelier - Atelier Desk</p>
          <h1 className="admin-title">
            {tab === "packages"
              ? "Packages"
              : tab === "campaigns"
                ? "Campaigns"
                : tab === "partners"
                  ? "Partners"
                  : tab === "guides"
                    ? "Journal"
                    : editingId
                      ? "Edit a Piece"
                      : "Add a Piece"}
          </h1>
        </div>
        <Link href="/" className="admin-link">View catalogue →</Link>
      </div>

      <div className="admin-tabs">
        <button
          className={"admin-tab" + (tab === "pieces" ? " on" : "")}
          onClick={() => setTab("pieces")}
        >
          Pieces
        </button>
        <button
          className={"admin-tab" + (tab === "packages" ? " on" : "")}
          onClick={() => setTab("packages")}
        >
          Packages
        </button>
        <button
          className={"admin-tab" + (tab === "campaigns" ? " on" : "")}
          onClick={() => setTab("campaigns")}
        >
          Campaigns
        </button>
        <button
          className={"admin-tab" + (tab === "prompts" ? " on" : "")}
          onClick={() => setTab("prompts")}
        >
          Prompts
        </button>
        <button
          className={"admin-tab" + (tab === "partners" ? " on" : "")}
          onClick={() => setTab("partners")}
        >
          Partners
        </button>
        <button
          className={"admin-tab" + (tab === "home" ? " on" : "")}
          onClick={() => setTab("home")}
        >
          Home
        </button>
        <button
          className={"admin-tab" + (tab === "guides" ? " on" : "")}
          onClick={() => setTab("guides")}
        >
          Journal
        </button>
      </div>

      {tab === "packages" ? (
        <PackagesAdmin />
      ) : tab === "partners" ? (
        <>
          <PartnerShowcaseAdmin />
          <PartnerLeadsAdmin />
        </>
      ) : tab === "home" ? (
        <>
          <HomeModulesAdmin />
          <OccasionTilesAdmin />
          <HouseTilesAdmin />
          <TryonShowcaseAdmin />
          <ReelShowcaseAdmin />
          <OnboardingReelsAdmin />
        </>
      ) : tab === "guides" ? (
        <GuidesAdmin />
      ) : tab === "prompts" ? (
        <PromptsAdmin />
      ) : tab === "campaigns" ? (
        <>
          <CampaignManager />
          <CampaignLinks />
        </>
      ) : (
        <>
          <form className="admin-card" onSubmit={fetchFromUrl}>
        <label className="admin-label">Product URL</label>
        <p className="admin-hint">
          Paste a link from Zara, H&amp;M, Gucci, Prada… We’ll pull the brand,
          name, price and image. You can edit anything before saving - or{" "}
          <button type="button" className="admin-inline-btn" onClick={startBlank}>
            add one manually
          </button>
          .
        </p>
        <div className="admin-row">
          <input
            type="url"
            className="admin-input"
            placeholder="https://www.zara.com/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className="btn-line admin-btn" disabled={busy}>
            {busy ? "Reading…" : "Fetch"}
          </button>
        </div>
      </form>

      {status && <p className="admin-status">{status}</p>}

      {hasDraft && (
        <form className="admin-card admin-form" onSubmit={save}>
          <div className="admin-fields">
            <Field label="Brand / house" value={draft.brand} onChange={set("brand")} />
            <Field label="Piece name" value={draft.name} onChange={set("name")} placeholder="Twisted gathered jersey midi dress" />

            <div className="admin-field-row">
              <label className="admin-field">
                <span className="admin-label">Price</span>
                <input
                  className="admin-input"
                  type="number"
                  min="0"
                  step="1"
                  value={draft.priceAmount}
                  onChange={set("priceAmount")}
                  placeholder="0"
                />
              </label>
              <label className="admin-field admin-field--narrow">
                <span className="admin-label">Currency</span>
                <select className="admin-input" value={draft.currency} onChange={set("currency")}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="admin-field">
              <span className="admin-label">Category</span>
              {/* Combobox: pick a suggested category or type a brand-new one. */}
              <input
                className="admin-input"
                list="cat-options"
                value={draft.category}
                onChange={set("category")}
                placeholder="Pick or type a new category…"
              />
              <datalist id="cat-options">
                {categoryOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>

            <div className="admin-field">
              <span className="admin-label">Style</span>
              <div className="chips-inline">
                {PRODUCT_STYLES.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={"chip" + (draft.style.includes(s) ? " on" : "")}
                    onClick={() => toggle("style", s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-field">
              <span className="admin-label">Colours</span>
              <div className="swatch-row">
                {COLOURS.map((c) => (
                  <button
                    type="button"
                    key={c.name}
                    className={"swatch" + (draft.colours.includes(c.name) ? " on" : "")}
                    onClick={() => toggle("colours", c.name)}
                    title={c.name}
                  >
                    <span
                      className="swatch-dot"
                      data-print={c.hex === null ? "" : undefined}
                      style={c.hex ? { background: c.hex } : undefined}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-field">
              <span className="admin-label">Occasions</span>
              <div className="chips-inline">
                {OCCASIONS.map((o) => (
                  <button
                    type="button"
                    key={o}
                    className={"chip" + (draft.occasions.includes(o) ? " on" : "")}
                    onClick={() => toggle("occasions", o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-field-row">
              <label className="admin-field">
                <span className="admin-label">Drop date</span>
                <input className="admin-input" type="date" value={draft.dropDate} onChange={set("dropDate")} />
              </label>
              <label className="admin-field">
                <span className="admin-label">OneTap score · {draft.oneTapScore}</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={draft.oneTapScore}
                  onChange={(e) => setDraft((d) => ({ ...d, oneTapScore: Number(e.target.value) }))}
                />
              </label>
            </div>

            <Field
              label="Stylist note"
              value={draft.stylistNote}
              onChange={set("stylistNote")}
              placeholder="The one italic line on the card"
            />

            <Field
              label="Purchase link"
              value={draft.buyUrl}
              onChange={set("buyUrl")}
              placeholder="Where members buy it - the retailer product page"
            />

            <label className="pkg-check" style={{ marginTop: "0.25rem" }}>
              <input
                type="checkbox"
                checked={draft.campaignOnly}
                onChange={(e) => setDraft((d) => ({ ...d, campaignOnly: e.target.checked }))}
              />
              Campaign only (e.g. FIFA jersey) - hidden from the Curator
            </label>

            <label className="admin-field">
              <span className="admin-label">Description</span>
              <textarea
                className="admin-input admin-textarea"
                rows={3}
                value={draft.description}
                onChange={set("description")}
                placeholder="Fabric, cut, fit, provenance - 2–3 plain sentences."
              />
            </label>

            <div className="admin-field">
              <span className="admin-label">
                Images
                <em className="profile-img-hint"> · first is primary · up to {MAX_IMAGES}</em>
              </span>
              {draft.images.map((img, i) => (
                <div key={i} className="admin-img-row">
                  <input
                    className="admin-input"
                    value={img}
                    placeholder={i === 0 ? "Primary image URL" : `Variant ${i + 1} URL`}
                    onChange={(e) => setImage(i, e.target.value)}
                  />
                  <button
                    type="button"
                    className="admin-img-rm"
                    onClick={() => removeImage(i)}
                    aria-label="Remove image"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="admin-img-actions">
                {draft.images.length < MAX_IMAGES && (
                  <button type="button" className="admin-inline-btn" onClick={addImage}>
                    + Add image URL
                  </button>
                )}
                <label className="admin-inline-btn admin-upload-btn">
                  {uploading ? "Uploading…" : "⤒ Upload file"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: "none" }}
                    disabled={uploading}
                    onChange={(e) => {
                      void uploadImageFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <p className="admin-hint" style={{ marginTop: 8 }}>
                Paste retailer image URLs, or upload files directly if a site blocks
                our capture.
              </p>
            </div>
          </div>

          <div className="admin-preview admin-gallery">
            {draft.images.filter(Boolean).length ? (
              draft.images.filter(Boolean).map((img, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={img} alt={`Preview ${i + 1}`} />
              ))
            ) : (
              <div className="admin-preview-empty">No image</div>
            )}
          </div>
          <button type="submit" className="btn-line admin-btn admin-save" disabled={busy}>
            {busy ? "Saving…" : editingId ? "Update piece" : "Save to catalogue"}
          </button>
          {editingId && (
            <button
              type="button"
              className="admin-inline-btn admin-cancel-edit"
              onClick={startBlank}
            >
              Cancel edit
            </button>
          )}
        </form>
      )}

          {/* Curator pieces - shown in the Curator grid; filterable by category */}
          {curatorItems.length > 0 && (
            <section className="admin-recent">
              <div className="admin-recent-head">
                <h2 className="admin-subtitle">Curator pieces - {curatorItems.length}</h2>
                <select
                  className="admin-input admin-cat-filter"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="">All ({curatorItems.length})</option>
                  {catOptions.map((c) => (
                    <option key={c} value={c}>
                      {c} ({catCounts[c] ?? 0})
                    </option>
                  ))}
                </select>
              </div>
              {shownCurator.length > 0 ? (
                <ul>{shownCurator.map(pieceRow)}</ul>
              ) : (
                <p className="admin-hint">No {catFilter} pieces yet.</p>
              )}
            </section>
          )}

          {/* Campaign pieces - FIFA jerseys etc., hidden from the Curator */}
          {campaignItems.length > 0 && (
            <section className="admin-recent">
              <h2 className="admin-subtitle">Campaign pieces - {campaignItems.length}</h2>
              <ul>{campaignItems.map(pieceRow)}</ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
}) {
  return (
    <label className="admin-field">
      <span className="admin-label">{label}</span>
      <input className="admin-input" value={value} onChange={onChange} placeholder={placeholder} />
    </label>
  );
}
