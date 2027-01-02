import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CreatorFonts from "@/components/creator-profile/CreatorFonts";
import PublicProfile from "@/components/creator-profile/PublicProfile";
import { getPublicProfile, getPublicRedirect } from "@/lib/creator-profile/store";
import { demoFixturesEnabled } from "@/lib/creator-profile/format";
import "../profile.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  if (!profile) return { title: "Profile unavailable", robots: { index: false, follow: false } };
  const title = `${profile.displayName} · Creator Profile`;
  const description = [profile.headline || profile.intro, profile.location].filter(Boolean).join(" · ");
  return {
    title,
    description,
    robots: profile.isDemo || profile.status !== "published" ? { index: false, follow: false } : undefined,
    openGraph: { title, description, type: "profile" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CreatorPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string }>;
}) {
  const { slug } = await params;
  const { src } = await searchParams;
  const redirected = await getPublicRedirect(slug);
  if (redirected) redirect(`/creator/${redirected}${src ? `?src=${encodeURIComponent(src)}` : ""}`);

  const profile = await getPublicProfile(slug);
  if (!profile) notFound();
  if (profile.isDemo && !demoFixturesEnabled()) notFound();

  return (
    <CreatorFonts>
      <PublicProfile profile={profile} source={src} />
    </CreatorFonts>
  );
}
