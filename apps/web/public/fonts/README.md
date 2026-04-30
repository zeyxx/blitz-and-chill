# Fonts

Self-hosted webfonts. Two consumers:

1. **Browser surfaces** (the entire app) load Fraunces / Inter Tight /
   JetBrains Mono through `next/font/google` in `apps/web/src/app/[locale]/layout.tsx`.
   Next downloads the binaries at build time and serves them from the same
   origin as the app — **no client-side CDN call**, axiom A7 satisfied.

2. **Server-rendered OG images** (Satori, in
   `apps/web/src/app/api/og/personality/archetype/[archetypeId]/route.tsx`)
   load the `.woff` files in this directory directly at runtime.
   Satori does not understand the `next/font` runtime, so the OG route ships
   with its own font binaries — same A7 guarantee, since the binaries live in
   the deployment artifact.

## Files

| File | Source | License |
| --- | --- | --- |
| `Fraunces-600.woff` | `@fontsource/fraunces@5` (semibold normal) | SIL OFL 1.1 |
| `Fraunces-400-italic.woff` | `@fontsource/fraunces@5` (regular italic) | SIL OFL 1.1 |
| `InterTight-600.woff` | `@fontsource/inter-tight@5` (semibold normal) | SIL OFL 1.1 |

To refresh: `curl -sL https://cdn.jsdelivr.net/npm/@fontsource/<family>@5/files/<file>.woff -o <file>.woff`.
