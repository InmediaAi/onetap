"use client";

import { useEffect, useRef } from "react";

/**
 * Auto-scrolling "in action" clip rail for the /reel landing (ported from the
 * FIFA microsite). Each clip only downloads + plays while it's on screen — the
 * track is duplicated for a seamless loop, so without lazy-loading every clip
 * would buffer at once. Renders nothing when there are no clips.
 */

function ShowcaseVideo({ src, poster }: { src: string; poster?: string }) {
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
  return <video ref={ref} poster={poster} loop muted playsInline preload="none" />;
}

export default function ShowcaseRail({
  clips,
  eyebrow = "Made on OneTap",
}: {
  clips: string[];
  eyebrow?: string;
}) {
  if (!clips.length) return null;
  return (
    <div className="tia">
      <span className="tia-eyebrow serif">{eyebrow}</span>
      <div className="tia-rail" aria-label="Reels made on OneTap">
        {/* duplicated track for a seamless slow auto-scroll */}
        <div className="tia-track">
          {[...clips, ...clips].map((src, i) => (
            <span
              key={i}
              className="tia-card"
              aria-hidden={i >= clips.length}
            >
              <span className="tia-poster">
                <ShowcaseVideo src={src} />
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
