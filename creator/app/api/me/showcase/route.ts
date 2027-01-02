import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { copyRemoteMedia } from "@/lib/media-copy";
import { isPhotoType, isReelType } from "@/lib/format";
import { autoPickShowcase, suggestionToPortfolio } from "@/lib/showcase";
import { getOwnerProfile, saveOwnerDraft } from "@/lib/store";
import type { Suggestion } from "@/lib/types";

async function materialize(userId: string, item: Suggestion) {
  const video = isReelType(item.mediaType, item.permalink);
  const source = video ? item.mediaUrl || item.thumbnailUrl || "" : item.mediaUrl || item.thumbnailUrl || "";
  const copied = source ? await copyRemoteMedia(userId, source, video ? "video" : "image") : { url: item.permalink || "", copied: false };
  let poster: string | undefined;
  if (video && item.thumbnailUrl) {
    const thumb = await copyRemoteMedia(userId, item.thumbnailUrl, "image");
    poster = thumb.url;
  }
  return suggestionToPortfolio(item, copied.url || item.permalink || "", poster);
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const profile = await getOwnerProfile(user.id);
  if (!profile) return NextResponse.json({ error: "No profile yet." }, { status: 404 });
  const body = (await req.json().catch(() => null)) as {
    skip?: boolean;
    reelIds?: string[];
    photoIds?: string[];
    socials?: CreatorProfileSocials;
  } | null;

  const suggestions = profile.suggestions || [];
  const followers = suggestions.find((item) => item.followers)?.followers;
  const picked = body?.skip
    ? autoPickShowcase(suggestions, followers)
    : {
        reels: (body?.reelIds || []).map((id) => suggestions.find((item) => item.id === id)).filter((item): item is Suggestion => Boolean(item)),
        photos: (body?.photoIds || []).map((id) => suggestions.find((item) => item.id === id)).filter((item): item is Suggestion => Boolean(item)),
      };

  const videos = [];
  const photos = [];
  for (const item of picked.reels.filter((entry) => isReelType(entry.mediaType, entry.permalink)).slice(0, 6)) {
    videos.push(await materialize(user.id, item));
  }
  for (const item of picked.photos.filter((entry) => isPhotoType(entry.mediaType, entry.permalink)).slice(0, 9)) {
    photos.push(await materialize(user.id, item));
  }

  const saved = await saveOwnerDraft(user.id, {
    ...profile,
    videos: videos.length ? videos : profile.videos,
    photos: photos.length ? photos : profile.photos,
    socials: body?.socials || profile.socials,
    showcaseDone: true,
  });
  return NextResponse.json({ profile: saved, next: `/${saved.slug}?edit=1` });
}

type CreatorProfileSocials = NonNullable<Awaited<ReturnType<typeof getOwnerProfile>>>["socials"];
