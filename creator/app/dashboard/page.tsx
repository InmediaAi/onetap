import DashboardClient from "@/components/DashboardClient";
import SiteHeader from "@/components/SiteHeader";

export default function DashboardPage() {
  return (
    <>
      <SiteHeader right={<a className="quiet" href="/editor">Editor</a>} />
      <DashboardClient />
    </>
  );
}
