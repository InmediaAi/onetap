"use client";

import { useEffect, useRef } from "react";

/**
 * A single background clip. Lazy-loads + plays only while on screen (mirrors the
 * FIFA ShowcaseVideo), so an off-screen strip of clips costs nothing.
 */
function ReelVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            if (!el.getAttribute("src")) el.setAttribute("src", src); // lazy-load
            el.play().catch(() => {});
          } else {
            el.pause();
          }
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);
  return <video ref={ref} loop muted playsInline preload="none" />;
}

/**
 * Auto-scrolling strip of admin-managed try-on clips, used as the darkened
 * background behind the /curator heading. The track is duplicated so the CSS
 * translateX(-50%) loop is seamless.
 */
export default function CuratorHeroReel({ clips }: { clips: string[] }) {
  if (!clips.length) return null;
  return (
    <div className="hero-reel" aria-hidden="true">
      <div className="hero-reel-track">
        {[...clips, ...clips].map((src, i) => (
          <span className="hero-reel-card" key={i}>
            <ReelVideo src={src} />
          </span>
        ))}
      </div>
    </div>
  );
}
