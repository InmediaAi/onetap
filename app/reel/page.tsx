import type { Metadata } from "next";
import { getReelShowcase } from "@/lib/data/reelShowcase";
import ReelStudio from "@/components/reel/ReelStudio";
import "./reel.css";

export const metadata: Metadata = {
  title: "OneTap Reel — one photo, one moment, one cinematic clip",
  description:
    "Upload a single photo, pick a moment — runway, street style, fashion week — and star in your own cinematic reel in under a minute. Preview free.",
};

/** Standalone consumer landing microsite — no global app header/footer. */
export default async function ReelPage() {
  const showcase = await getReelShowcase();
  return (
    <div className="reel-lp">
      <ReelStudio showcase={showcase} />
    </div>
  );
}
