import { redirect } from "next/navigation";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import { getSessionUser } from "@/lib/auth";
import { getOwnerProfile } from "@/lib/store";
import "../profile.css";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login");
  const profile = await getOwnerProfile(user.id);
  if (!profile) redirect("/");
  if (profile.showcaseDone) redirect(`/${profile.slug}?edit=1`);
  return <ShowcasePicker initial={profile} />;
}
