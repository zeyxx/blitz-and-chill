/**
 * The amber 1px hairline — single craft mark per surface, never a full-width
 * border. Default 64px wide. Use as <Hairline /> wherever the brand asks for
 * a divider; never <hr/> with default styling.
 */

interface HairlineProps {
  width?: number | string;
  className?: string;
}

export const Hairline = ({ width = 64, className }: HairlineProps) => (
  <hr
    className={`bc-hairline${className ? ` ${className}` : ""}`}
    style={{ width }}
    aria-hidden="true"
  />
);
