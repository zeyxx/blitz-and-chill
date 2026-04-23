import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import WelcomeOverlay from "@/components/onboarding/WelcomeOverlay";
import { WalletSection } from "@/components/wallet";

export default function Home() {
  const t = useTranslations();

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4">
      <WelcomeOverlay />
      <div className="text-center space-y-6 max-w-lg">
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
          Blitz<span className="text-accent">&amp;</span>Chill
        </h1>
        <p className="text-lg text-muted">
          {t("common.tagline")}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href="/play/solo"
            className="px-8 py-3 bg-accent hover:opacity-90 text-accent-foreground rounded-lg font-semibold text-lg transition-colors"
          >
            {t("home.playVsAi")}
          </Link>
        </div>

        <div className="pt-2">
          <Link
            href="/play/online"
            className="text-sm text-foreground/50 hover:text-foreground/80 transition-colors"
          >
            {t("home.playOnline")} (Beta)
          </Link>
        </div>

        <section className="py-8 border-t border-gray-200 mt-8">
          <h2 className="text-2xl font-bold mb-4">{t("home.solanaIntegration")}</h2>
          <WalletSection />
        </section>

        <p className="text-xs text-muted pt-2">
          {t("home.poweredBy")}
        </p>
      </div>
    </div>
  );
}
