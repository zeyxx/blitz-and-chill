"use client";

import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-zinc-900/80 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold text-white tracking-tight">
            Blitz<span className="text-green-500">&</span>Chill
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/play/solo"
            className="text-sm text-zinc-400 hover:text-white transition-colors"
          >
            Play Solo
          </Link>
        </div>
      </div>
    </nav>
  );
}
