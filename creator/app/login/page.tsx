"use client";

import { useEffect, useState } from "react";
import AuthSheet from "@/components/AuthSheet";
import SiteHeader from "@/components/SiteHeader";

export default function LoginPage() {
  const [mode, setMode] = useState<"signup" | "login">("login");

  useEffect(() => {
    void fetch("/api/me/session")
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) window.location.replace(data.next || "/dashboard");
      })
      .catch(() => undefined);
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ padding: "48px 20px 80px", maxWidth: 520 }}>
        <p className="micro">Account</p>
        <h1>Log in</h1>
        <p className="source">Stay on this creator site. Sign-in opens here.</p>
      </main>
      <AuthSheet open mode={mode} onClose={() => { window.location.href = "/"; }} onMode={setMode} />
    </>
  );
}
