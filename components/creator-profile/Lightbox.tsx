"use client";

import { useEffect } from "react";
import type { PortfolioItem } from "@/lib/creator-profile/types";

export default function Lightbox({
  item,
  onClose,
}: {
  item: PortfolioItem | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [item, onClose]);

  if (!item) return null;
  return (
    <div className="cp-lightbox" onClick={onClose} role="dialog" aria-modal="true">
      <button type="button" className="cp-lightbox-close" onClick={onClose}>
        Close
      </button>
      {item.mediaType === "video" ? (
        <video
          src={item.mediaUrl}
          poster={item.posterUrl}
          controls
          autoPlay
          playsInline
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.mediaUrl} alt={item.title || "Portfolio"} onClick={(e) => e.stopPropagation()} />
      )}
    </div>
  );
}
