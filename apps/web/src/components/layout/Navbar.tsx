"use client";

import { useTranslations, useLocale } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "@/components/auth/UserMenu";

export default function Navbar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const toggleLocale = () => {
    const next = locale === "en" ? "fr" : "en";
    router.replace(pathname, { locale: next });
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-card/80 backdrop-blur-md border-b border-card-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">
            Blitz<span className="text-accent">&amp;</span>Chill
          </span>
        </Link>

        <div className="flex items-center gap-3">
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
      </div>
    </nav>
  );
}
