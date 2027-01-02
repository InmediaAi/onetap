const LOCAL_FALLBACK = "http://localhost:3001";

function cleanHost(host: string): string {
  return host.split(",")[0]?.trim() || "";
}

function isLocalHost(host: string): boolean {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}

export function originFromHost(host?: string | null, proto?: string | null): string | null {
  const clean = cleanHost(host || "");
  if (!clean) return null;
  const local = isLocalHost(clean);
  const scheme = proto?.split(",")[0]?.trim() || (local ? "http" : "https");
  return `${scheme}://${clean}`;
}

export function deployedOrigin(): string | null {
  const vercel = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  if (!vercel) return null;
  return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
}

export function configuredOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "";
  if (!configured) return null;
  if (process.env.VERCEL && /localhost|127\.0\.0\.1/.test(configured)) return null;
  return configured;
}

export function fallbackOrigin(): string {
  return configuredOrigin() || deployedOrigin() || LOCAL_FALLBACK;
}

export function requestOrigin(req: Request): string {
  const url = new URL(req.url);
  return (
    originFromHost(req.headers.get("x-forwarded-host"), req.headers.get("x-forwarded-proto")) ||
    originFromHost(req.headers.get("host"), url.protocol.replace(":", "")) ||
    url.origin ||
    fallbackOrigin()
  );
}
