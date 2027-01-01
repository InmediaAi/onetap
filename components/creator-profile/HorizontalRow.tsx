"use client";

import { useRef } from "react";
import type { PortfolioItem } from "@/lib/creator-profile/types";

export default function HorizontalRow({
  items,
  kind,
  onOpen,
}: {
  items: PortfolioItem[];
  kind: "photo" | "reel";
  onOpen: (item: PortfolioItem) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, x: 0, left: 0 });

  function scrollBy(dir: number) {
    ref.current?.scrollBy({ left: dir * 280, behavior: "smooth" });
  }

  return (
    <div>
      <div className="cp-row-head">
        <span />
        <div className="cp-arrows">
          <button type="button" className="cp-arrow" onClick={() => scrollBy(-1)} aria-label="Previous">
            ‹
          </button>
          <button type="button" className="cp-arrow" onClick={() => scrollBy(1)} aria-label="Next">
            ›
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="cp-scroll"
        onPointerDown={(e) => {
          const el = ref.current;
          if (!el) return;
          drag.current = { down: true, x: e.clientX, left: el.scrollLeft };
        }}
        onPointerMove={(e) => {
          const el = ref.current;
          if (!el || !drag.current.down) return;
          el.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
        }}
        onPointerUp={() => {
          drag.current.down = false;
        }}
        onPointerLeave={() => {
          drag.current.down = false;
        }}
      >
        {items.map((item) => (
          <figure
            key={item.id}
            className={`cp-tile ${kind === "reel" ? "cp-tile-reel" : "cp-tile-photo"}`}
            style={{ margin: 0 }}
          >
            <button
              type="button"
              onClick={() => onOpen(item)}
              style={{ width: "100%", height: "100%", padding: 0, border: 0, cursor: "pointer", background: "transparent" }}
            >
              {kind === "reel" ? (
                <ReelMedia item={item} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.mediaUrl} alt={item.title || "Portfolio still"} />
              )}
              {kind === "reel" ? <span className="cp-play">▶</span> : null}
            </button>
            {(item.title || item.caption) && (
              <figcaption className="cp-cap">
                {[item.title, item.caption].filter(Boolean).join(" · ")}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}

function ReelMedia({ item }: { item: PortfolioItem }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  return (
    <video
      ref={videoRef}
      src={item.mediaUrl}
      poster={item.posterUrl}
      muted
      loop
      playsInline
      preload="metadata"
      onMouseEnter={() => {
        void videoRef.current?.play().catch(() => undefined);
      }}
      onMouseLeave={() => {
        const v = videoRef.current;
        if (!v) return;
        v.pause();
        v.currentTime = 0;
      }}
    />
  );
}
