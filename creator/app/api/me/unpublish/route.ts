import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { unpublishOwnerProfile } from "@/lib/store";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  try {
    const saved = await unpublishOwnerProfile(user.id);
    return NextResponse.json({ profile: saved });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not hide the page." }, { status: 400 });
  }
}
