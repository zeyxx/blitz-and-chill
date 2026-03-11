"use client";

import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-card/80 backdrop-blur-md border-b border-card-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">
            Blitz<span className="text-accent">&</span>Chill
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/play/solo"
            className="text-sm text-muted hover:text-foreground transition-colors"
          >
            Play Solo
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
