import "server-only";
import { createReadClient } from "@/lib/supabase/server";

/**
 * Admin-managed try-on clip URLs for the auto-scrolling background behind the
 * /curator heading. Public read (createReadClient); set in /admin → Home →
 * "Curator hero clips". Falls back to [] when Supabase is unconfigured or the
 * row is empty (the hero then renders as plain text).
 */
export async function getTryonShowcase(): Promise<string[]> {
  const db = createReadClient();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from("tryon_showcase")
      .select("clip_urls")
      .eq("id", "default")
      .maybeSingle();
    if (error || !data) return [];
    const urls = (data.clip_urls as string[] | null) ?? [];
    return urls.filter((u) => /^https?:\/\//i.test(u));
  } catch {
    return [];
  }
}
