"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function Footer() {
  const t = useTranslations("nav");

  return (
    <footer className="py-6 text-center text-xs text-muted safe-bottom">
      <Link href="/privacy" className="hover:text-foreground transition-colors">
        {t("privacy")}
      </Link>
      <span className="mx-2">·</span>
      <span>&copy; {new Date().getFullYear()} Blitz &amp; Chill</span>
    </footer>
  );
}
