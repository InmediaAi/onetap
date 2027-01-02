"use client";

import { useRef, type ReactNode } from "react";

export default function HorizontalRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  function scroll(dir: -1 | 1) {
    const node = ref.current;
    if (!node) return;
    node.scrollBy({ left: dir * Math.max(240, node.clientWidth * 0.7), behavior: "smooth" });
  }

  return (
    <div className="cp-rail-wrap">
      <button className="cp-rail-btn prev" type="button" aria-label="Previous" onClick={() => scroll(-1)}>
        ‹
      </button>
      <div className="cp-rail" ref={ref}>
        {children}
      </div>
      <button className="cp-rail-btn next" type="button" aria-label="Next" onClick={() => scroll(1)}>
        ›
      </button>
    </div>
  );
}
