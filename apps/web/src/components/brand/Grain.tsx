"use client";
/**
 * 2% paper grain texture. Apply on a forest-950 surface via the parent's
 * `.bc-grain` class — this component renders nothing visible itself; it's
 * the host element that wears the texture (CSS ::before pseudo).
 *
 * Usage:
 *   <div className="bc-grain"> ...page content... </div>
 *
 * Kept as a marker component for discoverability — when refactoring, you can
 * grep `<Grain` to find all surfaces that opt into the grain.
 */

export const Grain = () => null;
