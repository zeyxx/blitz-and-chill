import { useTranslations } from "next-intl";

export default function PrivacyPage() {
  const t = useTranslations("privacy");

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">{t("title")}</h1>
      <p className="text-xs text-muted mb-8">{t("lastUpdated")}</p>

      <p className="text-sm text-muted mb-8">{t("intro")}</p>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">{t("dataCollectedTitle")}</h2>
        <p className="text-sm text-muted mb-2">{t("dataCollectedDesc")}</p>
        <ul className="list-disc list-inside text-sm text-muted space-y-1">
          <li>{t("dataProfile")}</li>
          <li>{t("dataGames")}</li>
          <li>{t("dataRatings")}</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">{t("cookiesTitle")}</h2>
        <p className="text-sm text-muted">{t("cookiesDesc")}</p>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">{t("retentionTitle")}</h2>
        <p className="text-sm text-muted">{t("retentionDesc")}</p>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">{t("rightsTitle")}</h2>
        <p className="text-sm text-muted mb-2">{t("rightsDesc")}</p>
        <ul className="list-disc list-inside text-sm text-muted space-y-1">
          <li>{t("rightExport")}</li>
          <li>{t("rightDelete")}</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-semibold mb-2">{t("deletionTitle")}</h2>
        <p className="text-sm text-muted">{t("deletionDesc")}</p>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">{t("contactTitle")}</h2>
        <p className="text-sm text-muted">{t("contactDesc")}</p>
      </section>
    </div>
  );
}
