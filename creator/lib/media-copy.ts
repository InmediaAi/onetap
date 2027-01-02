import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { createServerSupabase, isSupabaseConfigured } from "./supabase/server";

function allowedHost(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (
      host.endsWith(".cdninstagram.com") ||
      host.endsWith(".fbcdn.net") ||
      host === "instagram.com" ||
      host.endsWith(".instagram.com")
    );
  } catch {
    return false;
  }
}

function extFor(contentType: string, fallback: string): string {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("mp4")) return "mp4";
  if (contentType.includes("quicktime")) return "mov";
  if (contentType.includes("webm")) return "webm";
  if (contentType.includes("jpeg") || contentType.includes("jpg")) return "jpg";
  return fallback;
}

export async function copyRemoteMedia(
  userId: string,
  sourceUrl: string,
  kind: "image" | "video",
): Promise<{ url: string; copied: boolean }> {
  if (!sourceUrl.startsWith("https://") || !allowedHost(sourceUrl)) {
    return { url: sourceUrl, copied: false };
  }
  try {
    const response = await fetch(sourceUrl, {
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: { accept: kind === "video" ? "video/*,*/*" : "image/*,*/*" },
    });
    if (!response.ok) return { url: sourceUrl, copied: false };
    const contentType = response.headers.get("content-type") || (kind === "video" ? "video/mp4" : "image/jpeg");
    const bytes = Buffer.from(await response.arrayBuffer());
    const max = kind === "video" ? 50 * 1024 * 1024 : 8 * 1024 * 1024;
    if (!bytes.length || bytes.length > max) return { url: sourceUrl, copied: false };
    const ext = extFor(contentType, kind === "video" ? "mp4" : "jpg");
    const filename = `${crypto.randomUUID()}.${ext}`;

    if (isSupabaseConfigured()) {
      const sb = await createServerSupabase();
      if (!sb) return { url: sourceUrl, copied: false };
      const objectPath = `${userId}/${filename}`;
      const { error } = await sb.storage.from("cp-portfolio").upload(objectPath, bytes, {
        contentType,
        upsert: false,
      });
      if (error) return { url: sourceUrl, copied: false };
      const { data } = sb.storage.from("cp-portfolio").getPublicUrl(objectPath);
      return { url: data.publicUrl, copied: true };
    }

    const dir = path.join(process.cwd(), "public", "uploads", userId);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), bytes);
    return { url: `/uploads/${userId}/${filename}`, copied: true };
  } catch {
    return { url: sourceUrl, copied: false };
  }
}
