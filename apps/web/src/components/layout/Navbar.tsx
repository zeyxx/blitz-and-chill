"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "@/components/auth/UserMenu";
import NavbarPersonality from "./NavbarPersonality";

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
          <Link
            href="/settings"
            className="text-sm text-muted hover:text-foreground transition-colors"
            aria-label={t("settings")}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
          </Link>
          <button
            onClick={toggleLocale}
            className="text-sm text-muted hover:text-foreground transition-colors uppercase font-mono"
            title={t("switchLang")}
          >
            {locale === "en" ? "FR" : "EN"}
          </button>
          <NavbarPersonality />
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
                <Link
                  href="/settings"
                  className="text-sm text-muted hover:text-foreground transition-colors py-1"
                >
                  {t("settings")}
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
