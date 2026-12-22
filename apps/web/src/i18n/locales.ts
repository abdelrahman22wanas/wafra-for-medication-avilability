export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const THEME_COOKIE = "wafra_theme";

export type ThemePref = "light" | "dark" | "system";

export const isLocale = (v: unknown): v is Locale => v === "ar" || v === "en";
export const isTheme = (v: unknown): v is ThemePref => v === "light" || v === "dark" || v === "system";
export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");
