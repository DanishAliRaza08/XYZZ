// The picture shown when a link to the shop is shared (WhatsApp, Facebook, X…) and a page has no photo of its own.
import { ImageResponse } from "next/og";

export const alt = "Fashion Rockstar — clothing for women and children";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #f7f5f1 0%, #efe3e5 55%, #e7d3d7 100%)", color: "#141312" }}>
        <div style={{ display: "flex", width: 120, height: 2, background: "#7a2e3b", marginBottom: 36 }} />
        <div style={{ fontSize: 92, letterSpacing: 18, fontFamily: "serif" }}>FASHION ROCKSTAR</div>
        <div style={{ fontSize: 30, letterSpacing: 10, color: "#6b655c", marginTop: 18 }}>LONDON · EST. 2024</div>
        <div style={{ fontSize: 34, marginTop: 48, color: "#7a2e3b" }}>Occasionwear & everyday clothing · Free UK delivery over £50</div>
      </div>
    ),
    size,
  );
}
