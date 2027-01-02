import CreatorFonts from "@/components/creator-profile/CreatorFonts";
import Dashboard from "@/components/creator-profile/Dashboard";
import SignInGate from "@/components/creator-profile/SignInGate";
import { getOwnerContext, getOwnerProfile, listOwnerEnquiries, ownerViewCount } from "@/lib/creator-profile/store";
import "../profile.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Creator Profile dashboard · OneTap Atelier" };

export default async function CreatorDashboardPage() {
  const ctx = await getOwnerContext();
  if (!ctx) {
    return (
      <CreatorFonts>
        <SignInGate next="/creator/dashboard" />
      </CreatorFonts>
    );
  }
  const [profile, enquiries, views] = await Promise.all([
    getOwnerProfile(),
    listOwnerEnquiries(),
    ownerViewCount(),
  ]);
  return (
    <CreatorFonts>
      <Dashboard profile={profile} enquiries={enquiries} views={views} />
    </CreatorFonts>
  );
}
