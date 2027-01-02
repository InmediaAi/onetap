"use client";

import { useState } from "react";

export default function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not update the password.");
      return;
    }
    window.location.href = data.next || "/dashboard";
  }

  return (
    <main className="wrap" style={{ padding: "48px 20px 80px", maxWidth: 520 }}>
      <h1>Choose a new password</h1>
      <form onSubmit={submit}>
        <label className="field-label" htmlFor="new-password">New password</label>
        <input
          className="field"
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className="field-error" role={error ? "alert" : undefined}>{error}</div>
        <button className="btn" type="submit" disabled={busy}>{busy ? "Saving" : "Save password"}</button>
      </form>
    </main>
  );
}
