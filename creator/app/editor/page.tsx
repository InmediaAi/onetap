import Link from "next/link";
import EditorClient from "@/components/EditorClient";
import SiteHeader from "@/components/SiteHeader";

export default function EditorPage() {
  return (
    <>
      <SiteHeader right={<Link className="quiet" href="/dashboard">Dashboard</Link>} />
      <EditorClient />
    </>
  );
}
