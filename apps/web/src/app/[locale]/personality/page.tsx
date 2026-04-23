"use client";

import { useTranslations } from "next-intl";
import { useWallet } from "@solana/wallet-adapter-react";
import { Link } from "@/i18n/navigation";
import { WalletButton } from "@/components/wallet";

export default function PersonalityPage() {
  const t = useTranslations("wallet");
  const { publicKey } = useWallet();

  if (!publicKey) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 gap-6">
        <div className="text-center max-w-sm">
          <h1 className="text-2xl font-bold mb-2">{t("chessPersonality")}</h1>
          <p className="text-sm text-muted mb-6">
            {t("noBadge")}
          </p>
          <WalletButton />
        </div>
      </div>
    );
  }

  const address = publicKey.toString();

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Link href="/personality" className="text-accent hover:underline text-sm mb-4 inline-block">
          ← {t("refresh")}
        </Link>
        <h1 className="text-2xl font-bold mb-2">{t("chessPersonality")}</h1>
        <p className="text-sm text-muted">
          {t("connected")} <code className="bg-muted px-2 py-1 rounded text-xs">
            {address.substring(0, 8)}...{address.substring(address.length - 8)}
          </code>
        </p>
      </div>

      <iframe
        src={`/api/og/personality/${address}`}
        className="w-full border border-card-border rounded-lg mb-8"
        style={{ aspectRatio: "1.91 / 1" }}
      />

      <div className="bg-card border border-card-border rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">{t("solanaWallet")}</h2>
        <p className="text-sm text-muted mb-4">
          Votre insigne de personnalité aux échecs est lié à votre adresse Solana.
          Partagez ce lien pour montrer votre personnalité!
        </p>
        <button
          onClick={() => {
            navigator.clipboard.writeText(
              `${window.location.origin}/personality/${address}`
            );
          }}
          className="px-4 py-2 bg-accent text-accent-foreground rounded text-sm font-medium hover:opacity-90 transition"
        >
          Copier le lien
        </button>
      </div>
    </div>
  );
}
