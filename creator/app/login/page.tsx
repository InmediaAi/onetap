import { redirect } from "next/navigation";
import LoginPanel from "@/components/LoginPanel";
import SiteHeader from "@/components/SiteHeader";
import { getSessionUser } from "@/lib/auth";
import { getOwnerProfile } from "@/lib/store";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    const profile = await getOwnerProfile(user.id);
    if (profile && (profile.showcaseDone || profile.status === "published")) redirect(`/${profile.slug}?edit=1`);
    redirect("/onboarding");
  }
  return (
    <>
      <SiteHeader />
      <LoginPanel />
    </>
  );
}
