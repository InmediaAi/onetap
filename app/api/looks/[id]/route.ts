import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Public share payload for /look/[id]. Uses the service role so generated_looks
 * can stay owner-only at RLS. Returns only the fields the share page needs.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data } = await db
    .from("generated_looks")
    .select("kind, generated_image, video_url, poster_url, product_id, utm_campaign")
    .eq("id", id)
    .maybeSingle();

  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    look: {
      id,
      kind: data.kind,
      assetUrl: data.generated_image ?? data.video_url,
      posterUrl: data.poster_url ?? undefined,
      productId: data.product_id ?? undefined,
      campaign: data.utm_campaign ?? undefined,
    },
  });
}
