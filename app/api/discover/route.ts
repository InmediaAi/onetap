import { NextResponse } from "next/server";
import { discoverProducts } from "@/lib/data/discover";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LIMIT = 48;

/** Free-text discovery search → { products, fellBack, q }. Never empty. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q") ?? "";
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(sp.get("limit")) || 24));

  const { products, fellBack } = await discoverProducts(q, limit);
  return NextResponse.json(
    { products, fellBack, q },
    { headers: { "Cache-Control": "no-store" } },
  );
}
