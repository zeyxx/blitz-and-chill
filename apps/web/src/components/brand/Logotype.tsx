/**
 * The signed logotype: "blitz & chill", lowercase, italic Fraunces, with the
 * custom hand-drawn ampersand inlined as SVG. The ampersand is the brand's
 * A5 craft mark — never restyled, never replaced by a typographic glyph.
 */

interface LogotypeProps {
  size?: number;
  /** Override color via inline style; defaults to the amber-500 token. */
  color?: string;
}

export const Logotype = ({ size = 18, color }: LogotypeProps) => (
  <span
    className="bc-logotype"
    style={{ fontSize: size, ...(color ? { color } : {}) }}
  >
    blitz
    <svg
      viewBox="0 0 64 80"
      className="bc-logotype__amp"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M 18 64 C 6 58, 6 42, 20 36 C 30 32, 38 26, 36 16 C 35 9, 28 6, 22 9 C 16 12, 16 20, 22 26 C 30 34, 44 44, 50 54 C 54 60, 50 66, 44 66 C 36 66, 30 60, 24 52 C 18 44, 14 36, 14 28"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M 50 60 C 56 62, 60 60, 60 56"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 22 12 C 24 11, 27 11, 29 12.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.5"
        fill="none"
      />
    </svg>
    chill
  </span>
);
