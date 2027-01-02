import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getSessionUser } from "@/lib/auth";
import { createServerSupabase, isSupabaseConfigured } from "@/lib/supabase/server";

const LIMITS: Record<string, { bucket: string; max: number; types: string[] }> = {
  avatar: { bucket: "cp-avatars", max: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  portfolio: {
    bucket: "cp-portfolio",
    max: 50 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/webm"],
  },
};

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") || "portfolio");
  const limit = LIMITS[kind] || LIMITS.portfolio;
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file." }, { status: 400 });
  if (!limit.types.includes(file.type)) return NextResponse.json({ error: "That file type is not allowed." }, { status: 400 });
  if (file.size > limit.max) return NextResponse.json({ error: "That file is too large." }, { status: 400 });

  const ext = file.name.split(".").pop() || "bin";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    const sb = await createServerSupabase();
    if (!sb) return NextResponse.json({ error: "Upload is not configured." }, { status: 503 });
    const objectPath = `${user.id}/${filename}`;
    const { error } = await sb.storage.from(limit.bucket).upload(objectPath, bytes, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const { data } = sb.storage.from(limit.bucket).getPublicUrl(objectPath);
    return NextResponse.json({ url: data.publicUrl, mediaType: file.type.startsWith("video/") ? "video" : "image" });
  }

  const dir = path.join(process.cwd(), "public", "uploads", user.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), bytes);
  return NextResponse.json({
    url: `/uploads/${user.id}/${filename}`,
    mediaType: file.type.startsWith("video/") ? "video" : "image",
  });
}
