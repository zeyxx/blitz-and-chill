"use client";

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";

export default function PublicPersonalityPage() {
  const t = useTranslations("wallet");
  const params = useParams();
  const address = params.address as string;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Link href="/personality" className="text-accent hover:underline text-sm mb-4 inline-block">
          ← {t("connected")}
        </Link>
        <h1 className="text-2xl font-bold mb-2">Soulbound Personality Card</h1>
        <p className="text-sm text-muted">
          <code className="bg-muted px-2 py-1 rounded text-xs">
            {address}
          </code>
        </p>
      </div>

      <div className="bg-card border border-card-border rounded-lg p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 border-4 border-dashed border-accent rounded-full flex items-center justify-center">
          <span className="text-2xl">⏳</span>
        </div>
        <h2 className="text-xl font-bold text-accent mb-2">Attestation en attente</h2>
        <p className="text-foreground/70 mb-6 max-w-md mx-auto">
          La lecture de cette carte Soulbound sera bientôt disponible via le SDK Metaplex Core. 
          Cette page sert d'espace réservé pour le consumer externe.
        </p>
      </div>
    </div>
  );
}
