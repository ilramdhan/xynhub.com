import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { notFound } from "next/navigation";
import { fontVariables } from "@/app/fonts";
import { ConsentBanner } from "@/components/layout/consent-banner";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { PageTransition } from "@/components/motion/page-transition";
import { env } from "@/config/env";
import { routing } from "@/i18n/routing";
import { GA_ID } from "@/lib/analytics";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: "XYN",
  // Known at build time, an image is built for one environment.
  robots: env.APP_ENV === "production" ? undefined : { index: false, follow: false },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const t = await getTranslations("layout");
  // Only what client components read. Page copy would otherwise be sent twice.
  const { common, layout, errors } = await getMessages();

  return (
    // next-themes sets the theme class before React hydrates.
    <html lang={locale} className={`${fontVariables} scroll-pt-16`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider messages={{ common, layout, errors }}>
          <ThemeProvider attribute="class" enableColorScheme={false} disableTransitionOnChange>
            <a
              href="#main"
              className="sr-only z-50 rounded-lg bg-background font-medium text-link underline focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-5 focus:py-3"
            >
              {t("skipLink")}
            </a>
            <Header />
            <main id="main" tabIndex={-1} className="flex-1 outline-none">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
            {GA_ID && <ConsentBanner />}
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
