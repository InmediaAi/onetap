import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ProfilePage from "@/components/profile/ProfilePage";
import { getSessionUser } from "@/lib/auth";
import { headers } from "next/headers";
import { fallbackOrigin, originFromHost } from "@/lib/origin";
import { getOwnerProfile, getPublicProfile, profileIsPrivate, recordView } from "@/lib/store";
import "../profile.css";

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
  searchParams: Promise<{ src?: string; edit?: string }>;
}) {
  const { slug } = await params;
  const { src, edit } = await searchParams;
  const result = await getPublicProfile(slug);
  if (result.redirectTo) redirect(`/${result.redirectTo}${src ? `?src=${encodeURIComponent(src)}` : ""}`);

  const user = await getSessionUser();
  const owner = user ? await getOwnerProfile(user.id) : null;
  const isOwner = Boolean(owner && owner.slug === slug);

  const profile = isOwner && owner ? owner : result.profile;
  if (!profile) {
    if (await profileIsPrivate(slug)) {
      return (
        <main className="wrap" style={{ padding: "64px 20px" }}>
          <h1>This page is private</h1>
          <p className="source">The creator has hidden this page.</p>
        </main>
      );
    }
    notFound();
  }
  if (!profile.isDemo && profile.status === "published") await recordView(profile.slug, src);

  const headerStore = await headers();
  const shareBase =
    originFromHost(headerStore.get("x-forwarded-host") || headerStore.get("host"), headerStore.get("x-forwarded-proto")) ||
    fallbackOrigin();
  return <ProfilePage initial={profile} source={src} isOwner={isOwner} startEditing={isOwner && edit === "1"} shareBase={shareBase} />;
}
