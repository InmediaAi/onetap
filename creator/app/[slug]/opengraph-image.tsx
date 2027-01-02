import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { profile } = await getPublicProfile(slug);
  const name = profile?.displayName || "Creator Profile";
  const line = [profile?.headline, profile?.location].filter(Boolean).join(" · ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", color: "#111111", padding: 64 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, textTransform: "uppercase" }}>OneTap Atelier</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 84, lineHeight: 0.9 }}>{name}</div>
            {line ? <div style={{ display: "flex", marginTop: 18, fontSize: 28, color: "#656565" }}>{line}</div> : null}
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#656565" }}>A page brands can book from</div>
        </div>
      </div>
    ),
    size,
  );
}
