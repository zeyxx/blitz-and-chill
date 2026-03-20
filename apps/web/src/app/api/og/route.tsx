import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") ?? "en";

  const subtitle =
    locale === "fr"
      ? "Joue aux echecs avec tes amis"
      : "Play chess with your friends";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#09090b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: "#ffffff" }}>
          <span>Blitz</span>
          <span style={{ color: "#f59e0b" }}>&amp;</span>
          <span>Chill</span>
        </div>
        <div style={{ fontSize: 32, color: "#a1a1aa", marginTop: 24 }}>
          {subtitle}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 48, fontSize: 64 }}>
          <span>♔</span>
          <span>♚</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=86400",
      },
    }
  );
}
