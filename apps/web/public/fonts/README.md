# Fonts

This directory is reserved for self-hosted webfonts. Today it is empty: the
brand layer pulls Fraunces, Inter Tight and JetBrains Mono through
`next/font/google`, which downloads the binaries at build time and serves
them from the same origin as the app — **no client-side CDN call**, axiom A7
satisfied.

If you ever need to bypass `next/font` (e.g. to ship a font Google doesn't
host, or a custom cut), drop `.woff2` files here and update the
`@font-face` declarations in `apps/web/src/app/brand.css` accordingly.
