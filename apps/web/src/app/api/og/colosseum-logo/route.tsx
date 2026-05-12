import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const dynamic = "force-static";

const FOREST_950 = "#0F1410";
const AMBER_500 = "#C89B5E";

/**
 * Renders the canonical B&C bookplate seal as a 1024×1024 PNG on
 * forest-950 background, amber-500 ink, padding ≈ 10%. Used as the
 * project logo asset for external directories (Colosseum, Discord,
 * social previews). Save the response body to
 * `apps/web/public/assets/colosseum-logo.png` and commit.
 */
export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: FOREST_950,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="80%"
          height="80%"
          viewBox="0 0 96 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g stroke={AMBER_500} strokeWidth="0.8" fill="none" opacity="0.85">
            <circle cx="48" cy="48" r="42" />
            <circle cx="48" cy="48" r="38" />
          </g>
          <g stroke={AMBER_500} strokeWidth="0.6" fill="none" opacity="0.55">
            <g>
              <line x1="48" y1="6" x2="48" y2="14" />
              <line x1="48" y1="82" x2="48" y2="90" />
              <line x1="6" y1="48" x2="14" y2="48" />
              <line x1="82" y1="48" x2="90" y2="48" />
            </g>
            <g transform="rotate(45 48 48)">
              <line x1="48" y1="6" x2="48" y2="14" />
              <line x1="48" y1="82" x2="48" y2="90" />
              <line x1="6" y1="48" x2="14" y2="48" />
              <line x1="82" y1="48" x2="90" y2="48" />
            </g>
            <g transform="rotate(22.5 48 48)">
              <line x1="48" y1="6" x2="48" y2="12" />
              <line x1="48" y1="84" x2="48" y2="90" />
              <line x1="6" y1="48" x2="12" y2="48" />
              <line x1="84" y1="48" x2="90" y2="48" />
            </g>
            <g transform="rotate(67.5 48 48)">
              <line x1="48" y1="6" x2="48" y2="12" />
              <line x1="48" y1="84" x2="48" y2="90" />
              <line x1="6" y1="48" x2="12" y2="48" />
              <line x1="84" y1="48" x2="90" y2="48" />
            </g>
          </g>
          <circle cx="48" cy="48" r="28" stroke={AMBER_500} strokeWidth="0.6" fill="none" opacity="0.7" />
          <g stroke={AMBER_500} strokeWidth="1.1" fill="none">
            <path d="M 38 56 L 38 44 L 42 48 L 48 38 L 54 48 L 58 44 L 58 56 Z" />
            <line x1="48" y1="34" x2="48" y2="40" />
            <line x1="45" y1="36" x2="51" y2="36" />
            <line x1="38" y1="60" x2="58" y2="60" opacity="0.6" />
          </g>
        </svg>
      </div>
    ),
    {
      width: 1024,
      height: 1024,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  );
}
