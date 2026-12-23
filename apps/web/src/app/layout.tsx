import type { Metadata, Viewport } from "next";
import { Alexandria, IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Inter } from "next/font/google";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Providers } from "@/components/providers";
import { dirOf, isLocale, isTheme, THEME_COOKIE } from "@/i18n/locales";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});
// First in the list, so Latin letters and digits use it. Its stand-in (Arial) has Arabic letters, which would hide Plex.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], adjustFontFallback: false });
/** Page titles only. One family for Arabic and English. */
const alexandria = Alexandria({ variable: "--font-alexandria", subsets: ["arabic", "latin"], weight: "900" });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const [title, description] = [t("title"), t("description")];
  return {
    title: { default: title, template: `%s · ${t("short")}` },
    description,
    openGraph: { type: "website", siteName: t("short"), title, description },
  };
}

export const viewport: Viewport = { themeColor: "#0B5D52", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const raw = await getLocale();
  const locale = isLocale(raw) ? raw : "ar";
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(themeCookie) ? themeCookie : "system";

  return (
    <html
      data-scroll-behavior="smooth"
      lang={locale}
      dir={dirOf(locale)}
      data-theme={theme}
      className={`${plexArabic.variable} ${inter.variable} ${alexandria.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg text-text">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
