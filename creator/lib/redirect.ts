const ALLOWED_NEXT = [/^\/$/, /^\/onboarding$/, /^\/dashboard$/, /^\/editor$/, /^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\?edit=1)?$/];

export function safeNextPath(value?: string | null, fallback = "/dashboard"): string {
  const next = (value || "").trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("://")) return fallback;
  if (ALLOWED_NEXT.some((pattern) => pattern.test(next))) return next;
  if (/^\/[a-z0-9-]+$/.test(next)) return next;
  return fallback;
}

export function requestOrigin(req: Request): string {
  const url = new URL(req.url);
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) return `${forwardedProto || url.protocol.replace(":", "")}://${forwardedHost}`;
  return url.origin;
}

export function authCallbackUrl(origin: string, next: string): string {
  return `${origin.replace(/\/$/, "")}/auth/callback?next=${encodeURIComponent(safeNextPath(next, "/onboarding"))}`;
}

export function browserOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) return window.location.origin;
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001").replace(/\/$/, "");
}
