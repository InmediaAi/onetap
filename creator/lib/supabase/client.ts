"use client";

import { createBrowserClient } from "@supabase/ssr";
import { sessionCookieOptions } from "./cookie";

export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createBrowserClient(url, anon, {
    cookieOptions: sessionCookieOptions(),
  });
}

export function isAuthConfiguredClient() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
