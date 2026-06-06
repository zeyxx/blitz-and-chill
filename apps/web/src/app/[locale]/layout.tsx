import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono, Fraunces, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { routing } from "@/i18n/routing";
import Navbar from "@/components/layout/Navbar";
import CookieBanner from "@/components/layout/CookieBanner";
import Footer from "@/components/layout/Footer";
import ErrorReporterInit from "@/components/layout/ErrorReporterInit";
import ServiceWorkerRegister from "@/components/layout/ServiceWorkerRegister";
import { SolanaProviders } from "@/components/layout/SolanaProviders";
import { AuthProviders } from "@/components/auth/AuthProviders";
import { ThemeProvider } from "@/lib/themes/provider";
import "../globals.css";
import "../brand.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Forest Evening brand fonts — next/font self-hosts these at build time.
// No runtime CDN call to fonts.googleapis.com (axiom A7: zero tracking).
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    title: t("title"),
    description: t("description"),
    manifest: "/manifest.json",
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${interTight.variable} ${jetbrainsMono.variable} antialiased`}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AuthProviders>
          <SolanaProviders>
            <ThemeProvider>
              <ErrorReporterInit />
              <ServiceWorkerRegister />
              <Navbar />
              <main className="pt-14">{children}</main>
              <Footer />
              <CookieBanner />
            </ThemeProvider>
          </SolanaProviders>
        </AuthProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
