import { Bodoni_Moda, Inter } from "next/font/google";
import Dashboard from "@/components/creator-profile/Dashboard";
import SignInGate from "@/components/creator-profile/SignInGate";
import { getOwnerContext, getOwnerProfile, listOwnerEnquiries, ownerViewCount } from "@/lib/creator-profile/store";
import "../profile.css";

const display = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cp-display",
  display: "swap",
});
const sans = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-cp-sans",
  display: "swap",
});

export const dynamic = "force-dynamic";
export const metadata = { title: "Creator Profile dashboard · OneTap Atelier" };

export default async function CreatorDashboardPage() {
  const ctx = await getOwnerContext();
  if (!ctx) {
    return (
      <div className={`${display.variable} ${sans.variable}`}>
        <SignInGate next="/creator/dashboard" />
      </div>
    );
  }
  const [profile, enquiries, views] = await Promise.all([
    getOwnerProfile(),
    listOwnerEnquiries(),
    ownerViewCount(),
  ]);
  return (
    <div className={`${display.variable} ${sans.variable}`}>
      <Dashboard profile={profile} enquiries={enquiries} views={views} />
    </div>
  );
}
