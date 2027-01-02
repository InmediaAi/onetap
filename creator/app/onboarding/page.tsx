import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import { getSessionUser } from "@/lib/auth";
import { ownMediaOnly } from "@/lib/media-guard";
import { getOwnerProfile } from "@/lib/store";
import "../profile.css";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login");
  const profile = await getOwnerProfile(user.id);
  if (!profile) redirect("/");
  if (profile.showcaseDone) redirect(`/${profile.slug}?edit=1`);
  return (
    <>
      <SiteHeader />
      <ShowcasePicker initial={ownMediaOnly(profile)} />
    </>
  );
}
