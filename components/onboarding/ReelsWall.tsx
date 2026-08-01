"use client";

/**
 * Onboarding left panel — an auto-scrolling masonry of our actual curated pieces
 * (columns drift up/down on a loop). Images come from /api/onboarding-reels: the
 * admin-managed list (/admin → Home → "Onboarding reels") if set, otherwise a
 * spread of catalog piece images. Decorative only.
 */

import { useEffect, useState } from "react";

export default function ReelsWall() {
  const [imgs, setImgs] = useState<string[]>([]);

  useEffect(() => {
    let on = true;
    fetch("/api/onboarding-reels")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (on && Array.isArray(d?.images)) setImgs(d.images);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);

  if (imgs.length === 0) return <div className="ob-reels" aria-hidden="true" />;

  // Distribute round-robin into three drifting columns.
  const cols: string[][] = [[], [], []];
  imgs.forEach((u, i) => cols[i % 3].push(u));

  return (
    <div className="ob-reels" aria-hidden="true">
      <div className="reels">
        {cols.map((col, ci) =>
          col.length ? (
            <div
              key={ci}
              className={"reel-col" + (ci % 2 === 1 ? " down" : "")}
              style={{ animationDuration: `${40 + ci * 7}s` }}
            >
              {/* doubled for a seamless -50% loop */}
              {[...col, ...col].map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt="" loading="lazy" />
              ))}
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}
