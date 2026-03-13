"use client";

import { useTranslations } from "next-intl";

export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("game");

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-lg">
        <div className="text-6xl">!</div>
        <h1 className="text-2xl font-bold text-danger">{t("error")}</h1>
        <p className="text-muted">
          {t("pageError")}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-6 py-3 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors"
          >
            {t("retry")}
          </button>
          <a
            href="/"
            className="px-6 py-3 bg-card hover:opacity-80 border border-card-border rounded-lg font-medium transition-colors"
          >
            {t("backToHome")}
          </a>
        </div>
      </div>
    </div>
  );
}
