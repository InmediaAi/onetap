"use client";

import Image from "next/image";
import { useState } from "react";

export default function EditorialImage({
  src,
  alt,
  className,
  priority = false,
  sizes = "100vw",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [ready, setReady] = useState(false);
  const local = src.startsWith("/");

  return (
    <span className={`ed-frame${ready || priority ? " is-ready" : ""}${className ? ` ${className}` : ""}`}>
      {local ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setReady(true)}
          placeholder="empty"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} onLoad={() => setReady(true)} />
      )}
    </span>
  );
}
