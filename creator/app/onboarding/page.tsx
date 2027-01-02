import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import { getSessionUser } from "@/lib/auth";
import { demoFixturesEnabled } from "@/lib/format";
import { getDemoProfile } from "@/lib/fixtures";
import { getOwnerProfile } from "@/lib/store";
import type { Suggestion } from "@/lib/types";
import "../profile.css";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login");
  const profile = await getOwnerProfile(user.id);
  if (!profile) redirect("/");
  if (profile.showcaseDone) redirect(`/${profile.slug}?edit=1`);
  let next = profile;
  if (!(profile.suggestions || []).length && demoFixturesEnabled()) {
    const demo = getDemoProfile("mira-solenne");
    const suggestions: Suggestion[] = [
      ...(demo?.videos || []).map((item) => ({
        id: item.id,
        caption: item.title || "Illustrative reel",
        mediaType: "VIDEO",
        mediaUrl: item.mediaUrl,
        thumbnailUrl: item.posterUrl,
        source: "Illustrative example",
        date: "2026-12-31",
      })),
      ...(demo?.photos || []).map((item) => ({
        id: item.id,
        caption: item.title || "Illustrative still",
        mediaType: "IMAGE",
        mediaUrl: item.mediaUrl,
        thumbnailUrl: item.mediaUrl,
        source: "Illustrative example",
        date: "2026-12-31",
      })),
    ];
    next = { ...profile, suggestions };
  }
  return (
    <>
      <SiteHeader />
      <ShowcasePicker initial={next} />
    </>
  );
}
