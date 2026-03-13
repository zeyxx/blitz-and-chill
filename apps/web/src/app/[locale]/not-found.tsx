import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("game");

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-lg">
        <div className="text-6xl font-bold text-muted">404</div>
        <h1 className="text-2xl font-bold">{t("error")}</h1>
        <p className="text-muted">
          {t("notFound")}
        </p>
        <a
          href="/"
          className="inline-block px-6 py-3 bg-success hover:bg-success-hover text-white rounded-lg font-medium transition-colors"
        >
          {t("backToHome")}
        </a>
      </div>
    </div>
  );
}
