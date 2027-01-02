import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PublicProfile from "@/components/PublicProfile";
import { getPublicProfile, recordView } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { profile } = await getPublicProfile(slug);
  if (!profile) return { title: "Profile", robots: { index: false, follow: false } };
  return {
    title: `${profile.displayName} · OneTap Creator Profile`,
    description: profile.intro || profile.headline || "Creator profile",
    robots: profile.isDemo ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: profile.displayName,
      description: profile.intro || "",
    },
  };
}

export default async function PublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string }>;
}) {
  const { slug } = await params;
  const { src } = await searchParams;
  const result = await getPublicProfile(slug);
  if (result.redirectTo) redirect(`/${result.redirectTo}${src ? `?src=${encodeURIComponent(src)}` : ""}`);
  if (!result.profile) notFound();
  if (!result.profile.isDemo) await recordView(result.profile.slug, src);
  return <PublicProfile profile={result.profile} source={src} />;
}
