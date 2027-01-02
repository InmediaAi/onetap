import type { CookieOptions } from "@supabase/ssr";

/** Cookie domain for shared login across onetapatelier.com subdomains. Empty locally. */
export function sessionCookieOptions(options?: CookieOptions): CookieOptions {
  const domain = process.env.SESSION_COOKIE_DOMAIN?.trim();
  return {
    ...options,
    ...(domain ? { domain } : {}),
    path: options?.path || "/",
    sameSite: options?.sameSite || "lax",
    secure: options?.secure ?? process.env.NODE_ENV === "production",
  };
}
