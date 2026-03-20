import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  const ogImageUrl = `/api/og?locale=${locale}`;

  return {
    title: t("ogGameTitle"),
    description: t("ogGameDescription"),
    openGraph: {
      title: t("ogGameTitle"),
      description: t("ogGameDescription"),
      images: [{ url: ogImageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("ogGameTitle"),
      description: t("ogGameDescription"),
      images: [ogImageUrl],
    },
  };
}

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return children;
}
