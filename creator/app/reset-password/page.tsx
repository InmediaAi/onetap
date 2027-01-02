import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import { getSessionUser } from "@/lib/auth";

export default async function ResetPasswordPage() {
  const user = await getSessionUser();
  if (!user) redirect("/?auth=login&confirm=failed");
  return (
    <>
      <SiteHeader />
      <ResetPasswordForm />
    </>
  );
}
