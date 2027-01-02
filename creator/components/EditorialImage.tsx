"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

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
  const imgRef = useRef<HTMLImageElement | null>(null);
  const local = src.startsWith("/");

  function noteSize(width: number, height: number) {
    if (fit !== "auto" || !width || !height) return;
    const ratio = width / height;
    setContain(Math.abs(ratio - 1) < 0.12 || ratio > 1.2);
  }

  function markReady(image: HTMLImageElement | null) {
    if (!image) return;
    setReady(true);
    noteSize(image.naturalWidth, image.naturalHeight);
  }

  useEffect(() => {
    setReady(false);
    const image = imgRef.current;
    if (image?.complete && image.naturalWidth > 0) markReady(image);
  }, [src]);

  return (
    <span className={`ed-frame${ready ? " is-ready" : ""}${contain ? " is-contain" : ""}${className ? ` ${className}` : ""}`}>
      {local ? (
        <Image
          ref={imgRef}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={(event) => markReady(event.currentTarget)}
          placeholder="empty"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          onLoad={(event) => markReady(event.currentTarget)}
        />
      )}
    </span>
  );
}
