import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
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

/**
 * Load a .woff font binary from /public/fonts. The OG route runs in the
 * Node runtime; we keep the read out of the request hot path by caching
 * the promises at module scope (Next.js reuses module instances across
 * invocations of the same route within a process).
 */
const fontsDir = path.join(process.cwd(), "public", "fonts");

async function readFont(filename: string): Promise<ArrayBuffer> {
  const buf = await readFile(path.join(fontsDir, filename));
  return buf.buffer.slice(
    buf.byteOffset,
    buf.byteOffset + buf.byteLength,
  ) as ArrayBuffer;
}

const fontsPromise = Promise.all([
  readFont("Fraunces-600.woff"),
  readFont("Fraunces-400-italic.woff"),
  readFont("InterTight-600.woff"),
]).then(([fraunces600, fraunces400Italic, interTight600]) => [
  {
    name: "Fraunces",
    data: fraunces600,
    weight: 600 as const,
    style: "normal" as const,
  },
  {
    name: "Fraunces",
    data: fraunces400Italic,
    weight: 400 as const,
    style: "italic" as const,
  },
  {
    name: "Inter Tight",
    data: interTight600,
    weight: 600 as const,
    style: "normal" as const,
  },
]);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ archetypeId: string }> },
) {
  const { archetypeId } = await params;
  if (!isArchetypeId(archetypeId)) {
    return new Response("Unknown archetype", { status: 404 });
  }
  const archetype = ARCHETYPES[archetypeId];
  const fonts = await fontsPromise;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: FOREST_950,
          padding: "88px 96px",
          fontFamily: "Fraunces",
          position: "relative",
        }}
      >
        <div
          style={{
            fontSize: 112,
            color: AMBER_500,
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: "-0.02em",
            marginTop: 24,
            display: "flex",
          }}
        >
          {archetype.name}
        </div>

        <div
          style={{
            fontSize: 32,
            color: `${CREAM_50}CC`,
            fontStyle: "italic",
            fontWeight: 400,
            marginTop: 32,
            maxWidth: 920,
            lineHeight: 1.3,
            display: "flex",
          }}
        >
          {archetype.tagline}
        </div>

        {/* Hairline — the single craft mark */}
        <div
          style={{
            position: "absolute",
            left: 96,
            bottom: 128,
            width: 64,
            height: 1,
            backgroundColor: AMBER_500,
          }}
        />

        {/* Public-facing confidence phrase placeholder. The archetype-only OG
            has no per-user signals to anchor a phrase, so we use a generic
            line that holds the same italic register without lying about a
            specific session. */}
        <div
          style={{
            position: "absolute",
            left: 96,
            bottom: 88,
            fontSize: 22,
            color: `${CREAM_50}99`,
            fontStyle: "italic",
            fontWeight: 400,
            display: "flex",
          }}
        >
          Une signature cognitive.
        </div>

        {/* Logotype "blitz & chill" — italic Fraunces, amber */}
        <div
          style={{
            position: "absolute",
            right: 96,
            bottom: 80,
            display: "flex",
            alignItems: "baseline",
            gap: 12,
            fontSize: 28,
            color: AMBER_500,
            fontStyle: "italic",
            fontWeight: 400,
            letterSpacing: "0.02em",
          }}
        >
          <span>blitz</span>
          <span>&amp;</span>
          <span>chill</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    },
  );
}
