import CreatorFonts from "@/components/creator-profile/CreatorFonts";
import Editor from "@/components/creator-profile/Editor";
import SignInGate from "@/components/creator-profile/SignInGate";
import { getOwnerContext, getOwnerProfile } from "@/lib/creator-profile/store";
import "../profile.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Creator Profile · OneTap Atelier" };

export default async function CreatorEditPage() {
  const ctx = await getOwnerContext();
  const profile = ctx ? await getOwnerProfile() : null;
  return (
    <CreatorFonts>
      {!ctx || !profile ? <SignInGate next="/creator/edit" /> : <Editor initial={profile} />}
    </CreatorFonts>
  );
}
