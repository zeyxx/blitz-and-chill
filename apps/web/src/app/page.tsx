import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-lg">
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
          Blitz<span className="text-accent">&</span>Chill
        </h1>
        <p className="text-lg text-muted">
          Chess, but social. Play solo against AI, challenge friends, stake your coins.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/play/solo"
            className="px-8 py-3 bg-success hover:bg-success-hover text-white rounded-lg font-semibold text-lg transition-colors"
          >
            Play vs AI
          </Link>
          <button
            disabled
            className="px-8 py-3 bg-card text-muted rounded-lg font-semibold text-lg cursor-not-allowed border border-card-border"
            title="Coming soon"
          >
            Play Online
          </button>
        </div>

        <p className="text-xs text-muted pt-2">
          Powered by Stockfish 18 — 10 difficulty levels
        </p>
      </div>
    </div>
  );
}
