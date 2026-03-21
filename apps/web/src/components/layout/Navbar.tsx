"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "@/components/auth/UserMenu";

export default function Navbar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleLocale = () => {
    const next = locale === "en" ? "fr" : "en";
    router.replace(pathname, { locale: next });
  };

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close menu on click outside
  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [menuOpen]);

  // Close menu on Escape key (a11y)
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-card/80 backdrop-blur-md border-b border-card-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">
            Blitz<span className="text-accent">&amp;</span>Chill
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/play/solo"
            className="text-sm text-muted hover:text-foreground transition-colors"
          >
            {t("playSolo")}
          </Link>
          <Link
            href="/leaderboard"
            className="text-sm text-muted hover:text-foreground transition-colors"
          >
            {t("leaderboard")}
          </Link>
          <button
            onClick={toggleLocale}
            className="text-sm text-muted hover:text-foreground transition-colors uppercase font-mono"
            title={t("switchLang")}
          >
            {locale === "en" ? "FR" : "EN"}
          </button>
          <ThemeToggle />
          <UserMenu />
        </div>

        {/* Mobile hamburger */}
        <div className="md:hidden" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex flex-col gap-1 p-2"
            aria-label="Menu"
            aria-expanded={menuOpen}
          >
            <span className={`block w-5 h-0.5 bg-foreground transition-transform ${menuOpen ? "rotate-45 translate-y-1.5" : ""}`} />
            <span className={`block w-5 h-0.5 bg-foreground transition-opacity ${menuOpen ? "opacity-0" : ""}`} />
            <span className={`block w-5 h-0.5 bg-foreground transition-transform ${menuOpen ? "-rotate-45 -translate-y-1.5" : ""}`} />
          </button>

          {menuOpen && (
            <div className="absolute top-14 right-0 left-0 bg-card border-b border-card-border shadow-lg">
              <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col gap-3">
                <Link
                  href="/play/solo"
                  className="text-sm text-muted hover:text-foreground transition-colors py-1"
                >
                  {t("playSolo")}
                </Link>
                <Link
                  href="/leaderboard"
                  className="text-sm text-muted hover:text-foreground transition-colors py-1"
                >
                  {t("leaderboard")}
                </Link>
                <div className="flex items-center gap-3 pt-1 border-t border-card-border">
                  <button
                    onClick={toggleLocale}
                    className="text-sm text-muted hover:text-foreground transition-colors uppercase font-mono"
                    title={t("switchLang")}
                  >
                    {locale === "en" ? "FR" : "EN"}
                  </button>
                  <ThemeToggle />
                  <UserMenu />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
