import { redirect } from "next/navigation";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = new URL(req.url);
  redirect(`/${slug}${url.search}`);
}
