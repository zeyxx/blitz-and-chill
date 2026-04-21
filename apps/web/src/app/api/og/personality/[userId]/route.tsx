import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import type { PersonalityResult, PersonalityConfidence } from "@blitzchill/shared";
import { findUserGamesForPersonality } from "@/lib/repositories/game.repository";
import {
  computeSignals,
  type GameForPersonality,
} from "@/lib/chess-personality/signals";
import { classify } from "@/lib/chess-personality/classifier";

// Node runtime required for Prisma access (findUserGamesForPersonality).
// Not edge — Prisma is incompatible and Fluid Compute is the recommended runtime.
export const runtime = "nodejs";

// V0 privacy model: userId is CUID (non-enumerable), passed raw in URL.
// The image is the only surface exposed — underlying stats remain auth-gated on
// /api/personality. Sharing the URL is opt-in by construction (user copies it).
// A token-based rotation layer can be added later without changing this surface.

const FOREST_950 = "#0F1410";
const AMBER_500 = "#C89B5E";
const CREAM_50 = "#F4EEE2";

function confidencePhrase(
  confidence: PersonalityConfidence,
  gamesAnalyzed: number
): string {
  if (confidence === "low") return `Esquisse sur ${gamesAnalyzed} parties.`;
  if (confidence === "medium") return `Révélé sur ${gamesAnalyzed} parties.`;
  return `Affirmé sur ${gamesAnalyzed} parties.`;
}

function PersonalityCard({ result }: { result: PersonalityResult }) {
  const { archetype, stats, confidence, signals } = result;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: FOREST_950,
        padding: "80px 96px",
        fontFamily: "Georgia, serif",
        position: "relative",
      }}
    >
      <div
        style={{
          fontSize: 112,
          color: AMBER_500,
          fontWeight: 600,
          lineHeight: 1,
          marginTop: 32,
          letterSpacing: "-0.02em",
        }}
      >
        {archetype.name}
      </div>

      <div
        style={{
          fontSize: 30,
          color: `${CREAM_50}CC`,
          fontStyle: "italic",
          marginTop: 28,
          maxWidth: 960,
          lineHeight: 1.3,
        }}
      >
        {archetype.tagline}
      </div>

      <div
        style={{
          display: "flex",
          gap: 72,
          marginTop: 84,
        }}
      >
        {stats.map((s) => (
          <div
            key={s.label}
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 240,
            }}
          >
            <div
              style={{
                fontSize: 13,
                color: `${CREAM_50}8C`,
                textTransform: "uppercase",
                letterSpacing: "0.14em",
                fontFamily: "system-ui, sans-serif",
                fontWeight: 500,
              }}
            >
              {s.label}
            </div>
            <div
              style={{
                fontSize: 40,
                color: CREAM_50,
                marginTop: 12,
                fontWeight: 400,
              }}
            >
              {s.value}
            </div>
          </div>
        ))}
      </div>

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

      <div
        style={{
          fontSize: 20,
          color: `${CREAM_50}99`,
          fontStyle: "italic",
          position: "absolute",
          left: 96,
          bottom: 88,
        }}
      >
        {confidencePhrase(confidence, signals.gamesAnalyzed)}
      </div>

      <div
        style={{
          position: "absolute",
          right: 96,
          bottom: 72,
          fontSize: 22,
          color: AMBER_500,
          fontStyle: "italic",
          letterSpacing: "0.02em",
        }}
      >
        blitz &amp; chill
      </div>
    </div>
  );
}

function FallbackCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: FOREST_950,
        fontFamily: "Georgia, serif",
        padding: "0 120px",
        position: "relative",
      }}
    >
      <div
        style={{
          fontSize: 80,
          color: AMBER_500,
          fontWeight: 600,
          letterSpacing: "-0.02em",
        }}
      >
        Blitz &amp; Chill
      </div>
      <div
        style={{
          fontSize: 28,
          color: `${CREAM_50}CC`,
          fontStyle: "italic",
          marginTop: 32,
          textAlign: "center",
          maxWidth: 800,
          lineHeight: 1.4,
        }}
      >
        Joue quelques parties pour révéler ton archétype.
      </div>
      <div
        style={{
          width: 64,
          height: 1,
          backgroundColor: AMBER_500,
          marginTop: 48,
        }}
      />
    </div>
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  const cardHeaders = {
    "Cache-Control": "public, max-age=300, s-maxage=300",
  };

  try {
    const rows = await findUserGamesForPersonality(userId);

    const games: GameForPersonality[] = rows.map((g) => ({
      result: g.result,
      endReason: g.endReason,
      whiteId: g.whiteId,
      blackId: g.blackId,
      moves: Array.isArray(g.moves)
        ? (g.moves as { san: string; timeMs?: number }[])
        : null,
    }));

    const signals = computeSignals(games, userId);
    const result = classify(signals);

    if (!result) {
      return new ImageResponse(<FallbackCard />, {
        width: 1200,
        height: 630,
        headers: cardHeaders,
      });
    }

    return new ImageResponse(<PersonalityCard result={result} />, {
      width: 1200,
      height: 630,
      headers: cardHeaders,
    });
  } catch (error) {
    console.error("[OG] /api/og/personality error:", error);
    return new ImageResponse(<FallbackCard />, {
      width: 1200,
      height: 630,
      headers: cardHeaders,
    });
  }
}
