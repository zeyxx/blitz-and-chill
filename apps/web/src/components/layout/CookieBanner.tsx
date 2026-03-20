"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const STORAGE_KEY = "cookie-notice-dismissed";

export default function CookieBanner() {
  const t = useTranslations("cookie");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-card-border px-4 py-3">
      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center gap-3 text-sm">
        <p className="text-muted flex-1 text-center sm:text-left">
          {t("notice")}{" "}
          <Link href="/privacy" className="text-accent hover:underline">
            {t("learnMore")}
          </Link>
        </p>
        <button
          onClick={dismiss}
          className="px-4 py-1.5 bg-accent text-accent-foreground rounded-lg text-sm font-medium transition-colors hover:opacity-90 whitespace-nowrap"
        >
          {t("dismiss")}
        </button>
      </div>
    </div>
  );
}
