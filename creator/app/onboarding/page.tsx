import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import OnboardingWait from "@/components/OnboardingWait";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import { getSessionUser } from "@/lib/auth";
import { ownMediaOnly } from "@/lib/media-guard";
import { getOwnerProfile } from "@/lib/store";
import "../profile.css";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login");

  let profile = null;
  try {
    profile = await getOwnerProfile(user.id);
  } catch (err) {
    console.error("onboarding load failed", err instanceof Error ? err.message : "onboarding failed");
  }

  if (profile && (profile.showcaseDone || profile.status === "published")) redirect(`/${profile.slug}?edit=1`);
  if (profile) {
    return (
      <>
        <SiteHeader />
        <ShowcasePicker initial={ownMediaOnly(profile)} />
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <OnboardingWait />
    </>
  );
}
