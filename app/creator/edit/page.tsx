import { Bodoni_Moda, Inter } from "next/font/google";
import Editor from "@/components/creator-profile/Editor";
import SignInGate from "@/components/creator-profile/SignInGate";
import { getOwnerContext, getOwnerProfile } from "@/lib/creator-profile/store";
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
export const metadata = { title: "Edit Creator Profile · OneTap Atelier" };

export default async function CreatorEditPage() {
  const ctx = await getOwnerContext();
  const profile = ctx ? await getOwnerProfile() : null;
  return (
    <div className={`${display.variable} ${sans.variable}`}>
      {!ctx || !profile ? <SignInGate next="/creator/edit" /> : <Editor initial={profile} />}
    </div>
  );
}
