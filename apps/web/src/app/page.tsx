"use client";

import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-lg">
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
          Blitz<span className="text-green-500">&</span>Chill
        </h1>
        <p className="text-lg text-zinc-400">
          Chess, but social. Play solo against AI, challenge friends, stake your coins.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/play/solo"
            className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-semibold text-lg transition-colors"
          >
            Play vs AI
          </Link>
          <button
            disabled
            className="px-8 py-3 bg-zinc-800 text-zinc-500 rounded-lg font-semibold text-lg cursor-not-allowed"
            title="Coming soon"
          >
            Play Online
          </button>
        </div>

        <p className="text-xs text-zinc-600 pt-2">
          Powered by Stockfish 18 — 10 difficulty levels
        </p>
      </div>
    </div>
  );
}
