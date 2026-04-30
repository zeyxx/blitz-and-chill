/**
 * The bookplate seal — a hand-engraved style ornament used exclusively in
 * the OWNER view of PersonalityCard as a wax-seal indicator of mint count.
 * The count is FELT (opacity ramp), not READ (no number). Never rendered
 * on the public OG share variant. Never interactive.
 */

interface BookplateSealProps {
  size?: number;
  /** 0 hides it. 1..6 ramps the seal opacity (0.55 -> 0.79). */
  mintCount: number;
}

export const BookplateSeal = ({ size = 96, mintCount }: BookplateSealProps) => {
  if (mintCount <= 0) return null;
  const opacity = 0.55 + Math.min(mintCount, 6) * 0.04;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ color: "var(--bc-accent)", opacity }}
    >
      <defs>
        <pattern
          id="bc-seal-hatch"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.3" opacity="0.35" />
        </pattern>
      </defs>
      <g stroke="currentColor" strokeWidth="0.8" fill="none" opacity="0.85">
        <circle cx="48" cy="48" r="42" />
        <circle cx="48" cy="48" r="38" />
      </g>
      <g stroke="currentColor" strokeWidth="0.6" fill="none" opacity="0.55">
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
      <circle cx="48" cy="48" r="28" stroke="currentColor" strokeWidth="0.6" fill="none" opacity="0.7" />
      <g stroke="currentColor" strokeWidth="1.1" fill="none">
        <path d="M 38 56 L 38 44 L 42 48 L 48 38 L 54 48 L 58 44 L 58 56 Z" />
        <line x1="48" y1="34" x2="48" y2="40" />
        <line x1="45" y1="36" x2="51" y2="36" />
        <line x1="38" y1="60" x2="58" y2="60" opacity="0.6" />
      </g>
      <path
        d="M 48 10 a 38 38 0 1 0 0.001 0 Z M 48 20 a 28 28 0 1 1 -0.001 0 Z"
        fill="url(#bc-seal-hatch)"
        fillRule="evenodd"
        opacity="0.4"
      />
    </svg>
  );
};
