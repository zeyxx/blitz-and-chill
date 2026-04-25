import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { ARCHETYPES } from "@/lib/chess-personality/archetypes";
import type { ArchetypeId } from "@blitzchill/shared";

export const runtime = "nodejs";

const FOREST_950 = "#0F1410";
const AMBER_500 = "#C89B5E";
const CREAM_50 = "#F4EEE2";

const ARCHETYPE_IDS = Object.keys(ARCHETYPES) as ArchetypeId[];

function isArchetypeId(value: string): value is ArchetypeId {
  return (ARCHETYPE_IDS as string[]).includes(value);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ archetypeId: string }> }
) {
  const { archetypeId } = await params;
  if (!isArchetypeId(archetypeId)) {
    return new Response("Unknown archetype", { status: 404 });
  }
  const archetype = ARCHETYPES[archetypeId];

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: FOREST_950,
          color: CREAM_50,
          padding: "80px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 36, color: AMBER_500, marginBottom: 24 }}>
          Personality Card
        </div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 700,
            marginBottom: 32,
            lineHeight: 1.1,
          }}
        >
          {archetype.name}
        </div>
        <div style={{ fontSize: 36, color: CREAM_50, opacity: 0.8, maxWidth: 900 }}>
          {archetype.tagline}
        </div>
        <div style={{ fontSize: 24, color: AMBER_500, marginTop: 64 }}>
          Blitz & Chill — Cognitive attestation on Solana
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
