import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { createServerSupabase } from "@/lib/supabase/ssr-server";
import { getOwnerContext } from "@/lib/creator-profile/store";
import { creatorSchemaReady } from "@/lib/creator-profile/db";

export const runtime = "nodejs";

const LIMITS = {
  avatar: { bucket: "cp-avatars", max: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  photo: { bucket: "cp-portfolio", max: 10 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  poster: { bucket: "cp-portfolio", max: 5 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp"] },
  video: { bucket: "cp-portfolio", max: 50 * 1024 * 1024, types: ["video/mp4", "video/webm", "video/quicktime"] },
} as const;

export async function POST(req: Request) {
  const ctx = await getOwnerContext();
  if (!ctx) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "photo") as keyof typeof LIMITS;
  const rule = LIMITS[kind] ?? LIMITS.photo;
  if (!(file instanceof File)) return NextResponse.json({ error: "File required" }, { status: 400 });
  if (file.size > rule.max) return NextResponse.json({ error: "This file is too large." }, { status: 400 });
  if (!rule.types.includes(file.type as never)) {
    return NextResponse.json({ error: "That file type is not supported." }, { status: 400 });
  }

  const ext = file.name.split(".").pop() || "bin";
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  if (!ctx.demo && (await creatorSchemaReady())) {
    const sb = await createServerSupabase();
    if (!sb) return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
    const storagePath = `${ctx.userId}/${filename}`;
    const { error } = await sb.storage.from(rule.bucket).upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data } = sb.storage.from(rule.bucket).getPublicUrl(storagePath);
    return NextResponse.json({ url: data.publicUrl, path: storagePath });
  }

  const dir = path.join(process.cwd(), "public", "creator-uploads", ctx.userId);
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buf);
  return NextResponse.json({ url: `/creator-uploads/${ctx.userId}/${filename}` });
}
