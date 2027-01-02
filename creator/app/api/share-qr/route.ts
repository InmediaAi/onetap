import { NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") || "";
  if (!/^https?:\/\//.test(url) || url.length > 500) {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }
  const png = await QRCode.toBuffer(url, { margin: 1, width: 240 });
  return new NextResponse(png, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
  });
}
