import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ShowcasePicker from "@/components/profile/ShowcasePicker";
import { getSessionUser } from "@/lib/auth";
import { claimDraft, needsImport } from "@/lib/claim";
import { ownMediaOnly } from "@/lib/media-guard";
import { getOwnerProfile } from "@/lib/store";
import "../profile.css";

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login");
  let profile = await getOwnerProfile(user.id);
  const pending = (await cookies()).get("cp_claim_links")?.value || "";
  if (needsImport(profile) && pending) {
    profile = await claimDraft(user.id, user.email, pending);
  }
  if (!profile) redirect("/");
  if (profile.showcaseDone || profile.status === "published") redirect(`/${profile.slug}?edit=1`);
  return (
    <>
      <SiteHeader />
      <ShowcasePicker initial={ownMediaOnly(profile)} />
    </>
  );
}
