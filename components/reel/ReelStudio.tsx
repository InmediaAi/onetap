"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { useHydrated } from "@/lib/useHydrated";
import { composeReel, VideoLimitError, SignInRequiredError } from "@/lib/generate";
import { downloadAsset } from "@/lib/download";
import { validateImageFile, IMAGE_GUIDELINE } from "@/lib/image/validate";
import { downscaleToDataUrl } from "@/lib/image/downscale";
import ResultModal from "@/components/ResultModal";
import ShowcaseRail from "@/components/reel/ShowcaseRail";
import { useToast } from "@/components/Toast";
import { track } from "@/lib/analytics";
import { EVENTS } from "@/lib/analytics/events";
import { getAttribution, setFirstTouch } from "@/lib/analytics/utm";
import { MOMENTS, getMoment, momentPrompt } from "@/lib/reel/moments";

type Stage = "form" | "gen" | "result";
interface Result { videoUrl: string; posterUrl?: string; lookId: string }

export default function ReelStudio({ showcase }: { showcase: string[] }) {
  const hydrated = useHydrated();
  const toast = useToast();

  const [bodyImg, setBodyImg] = useState<string | null>(null);
  const [upErr, setUpErr] = useState<string | null>(null);
  const [upChecking, setUpChecking] = useState(false);
  const [momentId, setMomentId] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  const moment = getMoment(momentId);
  const photo = bodyImg;
  const ready = Boolean(photo && moment);

  /* ---- attribute every /reel visit (first-touch sticky) ---- */
  useEffect(() => {
    if (!getAttribution()?.utm_campaign) {
      setFirstTouch({ utm_campaign: "reel", utm_source: "reel", utm_medium: "site" });
    }
  }, []);

  /* ---- core generation: garment-less, one video step, no sign-in required ---- */
  async function run(m: NonNullable<ReturnType<typeof getMoment>>, likeness: string) {
    setStage("gen");
    setError(null);
    startedRef.current = true;
    track(EVENTS.GENERATION_STARTED, { kind: "video", productId: `reel-${m.id}` });
    try {
      const res = await composeReel({
        kind: "video",
        likeness,
        prompt: momentPrompt(m), // scene → animated directly (no garment/image step)
        productId: `reel-${m.id}`,
      });
      setResult({ videoUrl: res.videoUrl, posterUrl: res.posterUrl, lookId: res.lookId });
      setStage("result");
    } catch (e) {
      // This page generates without a sign-in gate. If a configured server still
      // blocks it (401/402), surface it in the modal rather than forcing auth.
      const msg =
        e instanceof SignInRequiredError
          ? "Sign-in is required in this environment to generate."
          : e instanceof VideoLimitError
            ? "You’ve reached the generation limit for now."
            : e instanceof Error && e.message
              ? e.message
              : "We couldn’t create your reel. Please try again.";
      setError(msg);
      setStage("result");
    }
  }

  function generate() {
    if (!ready || !moment || !photo) return;
    void run(moment, photo);
  }

  async function pick(file?: File) {
    if (!file) return;
    setUpErr(null);
    setUpChecking(true);
    const check = await validateImageFile(file, "body");
    setUpChecking(false);
    if (!check.ok) {
      setUpErr(check.error ?? "That image can’t be used.");
      return;
    }
    // Downscale/re-encode before it becomes the inline data URL (camera photos
    // are large and would exceed the generation request-body limit otherwise).
    const url = await downscaleToDataUrl(file);
    setBodyImg(url);
    setResult(null);
  }

  /* ---- result actions ---- */
  async function downloadVideo() {
    if (!result?.videoUrl) return;
    const viewUrl = await downloadAsset(result.videoUrl, `onetap-reel-${result.lookId}`);
    toast.success("Download complete", {
      action: { label: "View", onClick: () => window.open(viewUrl, "_blank", "noopener") },
    });
    track(EVENTS.RESULT_DOWNLOADED, { kind: "video", productId: moment ? `reel-${moment.id}` : undefined, lookId: result.lookId });
  }

  function makeAnother() {
    setResult(null);
    setStage("form");
    startedRef.current = false;
  }

  async function shareVideo() {
    if (!result?.lookId) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/look/${result.lookId}`);
      toast.success("Link copied");
    } catch {
      /* clipboard unavailable */
    }
    track(EVENTS.RESULT_SHARED, { kind: "video", productId: moment ? `reel-${moment.id}` : undefined, lookId: result.lookId });
  }

  return (
    <>
      <header className="nav">
        <div className="wrap nav-inner">
          <div className="logo">
            <span className="mark serif">OneTap</span>
            <span className="tag">Reel</span>
          </div>
          <nav className="nav-links">
            <a className="link" href="/curator">Try Brand Clothes</a>
            <a className="link" href="/tryon">Try Any Clothes</a>
            <a className="btn" href="#make">Make my reel</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <span className="label"><span className="dot" />One photo · one moment · one tap</span>
            <h1 className="serif">Become the <em>main character</em> of your own reel</h1>
            <ShowcaseRail clips={showcase} eyebrow="Reels made on OneTap" />
          </div>

          <div className="creator" id="make">
            <div className="c-head">
              <span className="t serif">Make yours</span>
              <span className="steps-ind">
                <i className={photo ? "on" : ""} />
                <i className={moment ? "on" : ""} />
              </span>
            </div>
            <div className="c-body">
              {/* photo */}
              <div className="field">
                <div className="f-label">
                  <span><span className="stepno serif">i.</span>Your photo</span>
                  <span className="ok">{photo ? "Added" : ""}</span>
                </div>
                <label className={"up" + (bodyImg ? " filled" : "")}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }}
                  />
                  {bodyImg && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="preview" src={bodyImg} alt="" />
                  )}
                  <span className="u-icon">⤒</span>
                  <span className="u-t">Full-length photo</span>
                  <span className="u-s">Standing, head-to-toe, even light</span>
                  {(upChecking || upErr) && (
                    <span className={"up-warn" + (upErr ? " bad" : "")}>
                      {upErr ?? "Checking photo…"}
                    </span>
                  )}
                </label>
                <p className="up-err">{IMAGE_GUIDELINE}</p>
              </div>

              {/* moment */}
              <div className="field">
                <div className="f-label">
                  <span><span className="stepno serif">ii.</span>Choose the moment</span>
                  <span className="ok">{moment?.label ?? ""}</span>
                </div>
                <div className="moments-grid">
                  {MOMENTS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={"mp" + (momentId === m.id ? " sel" : "")}
                      onClick={() => { setMomentId(m.id); setResult(null); }}
                    >
                      <span className="mp-emoji" aria-hidden="true">{m.emoji}</span>
                      <span className="mp-label">{m.label}{m.trending && <span className="star">★</span>}</span>
                      <span className="mp-sub">{m.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="c-foot">
              <button className="btn" disabled={!ready} onClick={generate}>
                Generate my reel <span aria-hidden="true">→</span>
              </button>
              <div className="hint">
                {ready ? "One tap. Under a minute. No sign-up." : "Add a full-length photo and pick a moment."}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ResultModal
        open={stage === "gen" || stage === "result"}
        onClose={() => { setResult(null); setStage("form"); }}
        brand="Your Reel"
        name={moment?.label}
        turnLabel="Film"
        turnSub="The Reel"
        phase={stage === "gen" ? "video" : null}
        video={result?.videoUrl}
        poster={result?.posterUrl}
        videoLookId={result?.lookId}
        productId={moment ? `reel-${moment.id}` : undefined}
        error={stage === "result" && !result ? error : null}
        footer={
          result ? (
            <>
              <div className="mf-row">
                <button className="mf-btn" onClick={downloadVideo}>
                  <Download size={14} strokeWidth={1.7} /> Download
                </button>
                <button className="mf-btn alt" onClick={makeAnother}>Make another</button>
              </div>
              <button className="mf-share" onClick={shareVideo}>
                <Share2 size={13} strokeWidth={1.7} /> Share
              </button>
            </>
          ) : undefined
        }
      />

      <section className="reel-nav">
        <div className="wrap">
          <div className="sec-head">
            <span className="label">More ways to try</span>
            <h2 className="serif">Beyond the reel</h2>
          </div>
          <div className="nav-cards">
            <a className="nav-card" href="/curator">
              <span className="nc-k serif">Try Brand Clothes</span>
              <span className="nc-sub">Browse curated designer pieces and see them on you.</span>
              <span className="nc-go">Open Curator <span aria-hidden="true">→</span></span>
            </a>
            <a className="nav-card" href="/tryon">
              <span className="nc-k serif">Try Any Clothes</span>
              <span className="nc-sub">Upload any garment and spin it on you in 360°.</span>
              <span className="nc-go">Open 360° Try-On <span aria-hidden="true">→</span></span>
            </a>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap foot-inner">
          <div>
            <div className="logo"><span className="mark serif">OneTap</span><span className="tag">Reel</span></div>
            <p className="roman">© MMXXVI OneTap</p>
            <p className="rl-foot-links">
              <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
            </p>
          </div>
          <p className="legal">
            Cinematic entertainment created from your uploaded photo. Your likeness is yours; consent is explicit and deletion is honoured.
          </p>
        </div>
      </footer>

      {hydrated && stage === "form" && (
        <div className="sticky-cta"><a className="btn" href="#make">Make my reel</a></div>
      )}
    </>
  );
}
