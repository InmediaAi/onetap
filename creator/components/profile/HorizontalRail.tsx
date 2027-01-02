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
      <div className="cp-rail-nav">
        <button className="cp-rail-btn" type="button" onClick={() => scroll(-1)}>Prev</button>
        <button className="cp-rail-btn" type="button" onClick={() => scroll(1)}>Next</button>
      </div>
      <div className="cp-rail" ref={ref}>
        {children}
      </div>
    </div>
  );
}
