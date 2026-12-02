import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Onest, Unbounded } from "next/font/google";
import { AnalyticsScript } from "@/components/AnalyticsScript";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SkipLink } from "@/components/SkipLink";
import { resolveLocale } from "@/i18n/locale";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/seo";
import "../globals.css";

// Onest (text) and Unbounded (headings and money), self-hosted by next/font: downloaded at build
// time, so visitors' browsers never contact Google. "cyrillic-ext" is required: it holds the
// Kazakh letters ә ғ қ ң ө ұ ү һ. Without it those letters would silently fall back to another
// font. Numbers use tabular figures where alignment matters (`tabular-nums`).
// next/font reads these options at build time, so they must be literals (no spreads or helpers).
const onest = Onest({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-onest",
  display: "swap",
});
const unbounded = Unbounded({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-unbounded",
  display: "swap",
});

// This is the root layout: it lives under the [locale] segment so <html lang> is correct for
// every page. (Next.js allows a root layout under a dynamic segment.)

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("siteName"), template: `%s | ${t("siteName")}` },
    description: t("description"),
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      locale: locale === "kk" ? "kk_KZ" : "ru_KZ",
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await resolveLocale(params);

  return (
    <html lang={locale} className={`${onest.variable} ${unbounded.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <NextIntlClientProvider>
          <SkipLink />
          <SiteHeader />
          {/* tabIndex -1 lets the skip link move keyboard focus here. */}
          <main id="main" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
        <AnalyticsScript />
      </body>
    </html>
  );
}
