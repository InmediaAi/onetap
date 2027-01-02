"use client";

import { useState } from "react";
import AuthSheet from "@/components/AuthSheet";

export default function LoginPanel() {
  const [mode, setMode] = useState<"signup" | "login">("login");
  return (
    <>
      <main className="wrap" style={{ padding: "48px 20px 80px", maxWidth: 520 }}>
        <h1>Log in</h1>
        <p className="source">Stay on this creator site. Sign-in opens here.</p>
      </main>
      <AuthSheet open mode={mode} onClose={() => { window.location.href = "/"; }} onMode={setMode} />
    </>
  );
}
