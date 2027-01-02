"use client";

import { useEffect } from "react";
import { safeNextPath } from "@/lib/redirect";

export default function AuthCompletePage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = safeNextPath(params.get("next"), "/onboarding");
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: "onetap-auth", next }, window.location.origin);
      window.close();
      return;
    }
    window.location.replace(next);
  }, []);

  return (
    <main className="wrap" style={{ padding: "64px 20px" }}>
      <p className="micro">Account</p>
      <h1>Finishing sign-in</h1>
      <p className="source">You are staying on the creator site.</p>
    </main>
  );
}
