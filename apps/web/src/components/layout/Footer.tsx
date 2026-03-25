"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function Footer() {
  const t = useTranslations("nav");

  return (
    <footer className="py-6 text-center text-xs text-muted safe-bottom space-y-1">
      <div>
        <Link href="/privacy" className="hover:text-foreground transition-colors">
          {t("privacy")}
        </Link>
        <span className="mx-2">&middot;</span>
        <span>&copy; {new Date().getFullYear()} Blitz &amp; Chill</span>
      </div>
      <div className="opacity-50">
        Powered by{" "}
        <a href="https://github.com/lichess-org/stockfish.wasm" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors underline">
          Stockfish
        </a>
        {" "}(GPLv3)
      </div>
    </footer>
  );
}
