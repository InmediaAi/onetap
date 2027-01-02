"use client";

export default function OnboardingError({ reset }: { reset: () => void }) {
  return (
    <main className="wrap" style={{ padding: "64px 20px" }}>
      <h1>Your page is still opening</h1>
      <p className="source">The Instagram import is finishing. Try again in a moment.</p>
      <button className="btn" type="button" onClick={() => reset()} style={{ marginTop: 24 }}>
        Try again
      </button>
    </main>
  );
}
