import "server-only";
import { createReadClient } from "@/lib/supabase/server";
import { fetchProducts } from "@/lib/data/getProducts";

/**
 * Admin-managed image URLs for the onboarding sign-in "reels wall" (set in
 * /admin → Home → "Onboarding reels"). Public read. Returns [] when unconfigured
 * or empty — callers fall back to curated catalog imagery.
 */
export async function getOnboardingReels(): Promise<string[]> {
  const db = createReadClient();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from("onboarding_reels")
      .select("image_urls")
      .eq("id", "default")
      .maybeSingle();
    if (error || !data) return [];
    const urls = (data.image_urls as string[] | null) ?? [];
    return urls.filter((u) => /^https?:\/\//i.test(u));
  } catch {
    return [];
  }
}

/**
 * The images the onboarding wall should show: the admin list if set, otherwise a
 * spread of curated catalog piece images (so it always shows real pieces).
 */
export async function getOnboardingReelImages(limit = 12): Promise<string[]> {
  const admin = await getOnboardingReels();
  if (admin.length) return admin.slice(0, 24);
  const products = await fetchProducts().catch(() => []);
  return products
    .map((p) => p.imageUrl)
    .filter((u): u is string => Boolean(u))
    .slice(0, limit);
}
