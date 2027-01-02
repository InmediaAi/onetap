import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/creator-profile/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  const name = profile?.displayName || "Creator Profile";
  const line = [profile?.headline, profile?.location].filter(Boolean).join(" · ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#ffffff",
          color: "#111111",
          padding: 64,
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase" }}>OneTap Atelier</div>
          <div>
            <div style={{ fontSize: 84, lineHeight: 0.9, textTransform: "uppercase" }}>{name}</div>
            {line ? <div style={{ marginTop: 18, fontSize: 28, color: "#6b6b6b" }}>{line}</div> : null}
          </div>
          <div style={{ fontSize: 22, color: "#6b6b6b" }}>UGC and brand collaborations</div>
        </div>
      </div>
    ),
    size,
  );
}
