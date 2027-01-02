"use client";

const FALLBACK_KEY = "otp-admin-fallback";

/** Temporary password-fallback secret, kept only for the current tab session. */
export function setAdminFallbackPassword(password: string | null) {
  if (typeof window === "undefined") return;
  if (password) sessionStorage.setItem(FALLBACK_KEY, password);
  else sessionStorage.removeItem(FALLBACK_KEY);
}

/**
 * fetch() wrapper for /api/admin routes. Session cookies authenticate the
 * allowlist path. While ADMIN_EMAILS is unset, the temporary password fallback
 * is sent as x-admin-password.
 */
export function adminFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (typeof window !== "undefined") {
    const pw = sessionStorage.getItem(FALLBACK_KEY);
    if (pw) headers.set("x-admin-password", pw);
  }
  return fetch(input, { ...init, headers });
}
