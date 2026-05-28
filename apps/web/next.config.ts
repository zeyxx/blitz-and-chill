import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Disable Turbopack on Vercel to avoid Tailwind 4 native binary cascade.
  // Local dev: next dev --turbopack (fast)
  // Vercel/build: SWC bundler (no native binary issues with Tailwind 4)
  experimental:
    process.env.VERCEL === "1"
      ? { turbopack: false }
      : {},

  // Allow importing from monorepo packages
  transpilePackages: ["@blitzchill/shared", "@blitzchill/db"],

  // Security + CORS isolation headers
  async headers() {
    return [
      {
        // Global security headers for all routes
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // 'unsafe-eval' CSP token added dev-only for React RSC callstack helpers.
              // Production build strips it — strict script-src in prod.
              `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              // Solana endpoints — official clusters for read/write + websocket
              // subscriptions used by web3.js + umi. Devnet is the hackathon
              // default, mainnet-beta the J11 bascule, testnet for completeness.
              // *.helius-rpc.com / *.quicknode.com cover the typical premium
              // RPC overrides via NEXT_PUBLIC_SOLANA_RPC.
              // Arweave gateways (arweave.net, *.irys.xyz) are needed for the
              // browser to read uploaded permit metadata after mint.
              `connect-src 'self' https://api.mainnet-beta.solana.com https://api.devnet.solana.com https://api.testnet.solana.com wss://api.mainnet-beta.solana.com wss://api.devnet.solana.com wss://api.testnet.solana.com https://*.helius-rpc.com wss://*.helius-rpc.com https://*.quicknode.com wss://*.quicknode.com https://arweave.net https://*.arweave.net https://*.irys.xyz https://connect.solflare.com https://phantom.app https://*.phantom.app ${process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001"} ${process.env.NEXT_PUBLIC_SOCKET_URL?.replace("http", "ws") || "ws://localhost:3001"}`,
              "font-src 'self'",
              "frame-src 'self' https://connect.solflare.com https://phantom.app https://*.phantom.app",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "geolocation=(), microphone=(), camera=()",
          },
        ],
      },
      {
        // COOP/COEP for Stockfish WASM multi-threading (SharedArrayBuffer)
        // Safe: OAuth uses redirect flow (not popup), so COOP same-origin is fine
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
