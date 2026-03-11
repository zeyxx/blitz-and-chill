import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow importing from monorepo packages
  transpilePackages: ["@blitzchill/shared"],

  // Headers for Stockfish WASM
  async headers() {
    return [
      {
        source: "/stockfish/:path*",
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
