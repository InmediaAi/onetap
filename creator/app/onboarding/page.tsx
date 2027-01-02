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

  let profile = null;
  try {
    profile = await getOwnerProfile(user.id);
    const pending = (await cookies()).get("cp_claim_links")?.value || "";
    if (needsImport(profile) && pending) {
      profile = await claimDraft(user.id, user.email, pending);
    }
  } catch (err) {
    console.error("onboarding load failed", err instanceof Error ? err.message : "onboarding failed");
  }

  if (!profile) {
    return (
      <>
        <SiteHeader />
        <main className="wrap" style={{ padding: "64px 20px" }}>
          <h1>Your page is still opening</h1>
          <p className="source">The Instagram import is finishing. Refresh in a moment.</p>
        </main>
      </>
    );
  }
  if (profile.showcaseDone || profile.status === "published") redirect(`/${profile.slug}?edit=1`);
  return (
    <>
      <SiteHeader />
      <ShowcasePicker initial={ownMediaOnly(profile)} />
    </>
  );
}
