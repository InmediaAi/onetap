import "server-only";
import { createReadClient } from "@/lib/supabase/server";

/**
 * Admin-managed clip URLs for the auto-scrolling "Reels made on OneTap" rail on
 * the /reel landing. Separate from tryon_showcase (the Curator hero) so the reel
 * page can show different references. Public read (createReadClient); set in
 * /admin → Home → "Reel showcase clips". Falls back to [] when Supabase is
 * unconfigured or the row is empty (the rail then hides).
 */
export async function getReelShowcase(): Promise<string[]> {
  const db = createReadClient();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from("reel_showcase")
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
