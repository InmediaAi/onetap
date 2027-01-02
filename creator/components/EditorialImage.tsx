"use client";

import Image from "next/image";
import { useState } from "react";

export default function EditorialImage({
  src,
  alt,
  className,
  priority = false,
  sizes = "100vw",
  fit = "cover",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  fit?: "cover" | "contain" | "auto";
}) {
  const [ready, setReady] = useState(false);
  const [contain, setContain] = useState(fit === "contain");
  const local = src.startsWith("/");

  function noteSize(width: number, height: number) {
    if (fit !== "auto" || !width || !height) return;
    const ratio = width / height;
    setContain(Math.abs(ratio - 1) < 0.12 || ratio > 1.2);
  }

  return (
    <span className={`ed-frame${ready || priority ? " is-ready" : ""}${contain ? " is-contain" : ""}${className ? ` ${className}` : ""}`}>
      {local ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={(event) => {
            setReady(true);
            noteSize(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight);
          }}
          placeholder="empty"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          onLoad={(event) => {
            setReady(true);
            noteSize(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight);
          }}
        />
      )}
    </span>
  );
}
