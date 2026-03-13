/**
 * Root layout is a passthrough — html/body live in [locale]/layout.tsx
 * so we can set lang={locale} on the <html> element.
 * Metadata lives in [locale]/layout.tsx via generateMetadata for i18n.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
