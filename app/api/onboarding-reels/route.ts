import { NextResponse } from "next/server";
import { getOnboardingReelImages } from "@/lib/data/onboardingReels";

export const runtime = "nodejs";
export const revalidate = 3600; // refresh hourly; decorative, safe to cache

/** Public: images for the onboarding reels wall (admin list, else catalog pieces). */
export async function GET() {
  const images = await getOnboardingReelImages(12).catch(() => []);
  return NextResponse.json({ images });
}
