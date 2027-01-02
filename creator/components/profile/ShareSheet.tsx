"use client";

import { useState } from "react";

export default function ShareSheet({
  url,
  title,
  onClose,
}: {
  url: string;
  title: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(`${title} · ${url}`);

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <div className="cp-share-pop" role="dialog" aria-label="Share this page">
      <p className="cp-kicker">Share</p>
      <p style={{ wordBreak: "break-all" }}>{url}</p>
      <div className="cp-actions">
        <button className="cp-solid" type="button" onClick={() => void nativeShare()}>
          {copied ? "Copied" : "Share or copy"}
        </button>
        <button className="cp-ghost" type="button" onClick={onClose}>Close</button>
      </div>
      <p className="cp-muted" style={{ marginTop: 12 }}>
        <a href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        {" · "}
        <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encoded}`}>Email</a>
        {" · "}
        <a href={`https://twitter.com/intent/tweet?url=${encoded}`} target="_blank" rel="noopener noreferrer">X</a>
        {" · "}
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/share-qr?url=${encoded}`} alt="QR code for this profile" width={140} height={140} />
    </div>
  );
}
