import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getOwnerProfile } from "@/lib/store";

export default async function EditorPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const profile = await getOwnerProfile(user.id);
  if (!profile) redirect("/onboarding");
  if (!profile.showcaseDone) redirect("/onboarding");
  redirect(`/${profile.slug}?edit=1`);
}
