"use client";

import { signInWithProvider } from "@/lib/auth/client";

export default function SignInGate({ next }: { next: string }) {
  return (
    <main className="cp" style={{ padding: "80px 24px", maxWidth: 520, margin: "0 auto" }}>
      <p className="cp-kicker">OneTap Atelier</p>
      <h1 className="cp-name" style={{ fontSize: 48 }}>
        Creator Profile
      </h1>
      <p className="cp-intro">
        Sign in with the same OneTap Atelier account you already use. There is no second login.
      </p>
      <div className="cp-actions">
        <button type="button" className="cp-btn" onClick={() => void signInWithProvider("google", next)}>
          Continue with Google
        </button>
        <button type="button" className="cp-btn cp-btn-ghost" onClick={() => void signInWithProvider("apple", next)}>
          Continue with Apple
        </button>
      </div>
    </main>
  );
}
