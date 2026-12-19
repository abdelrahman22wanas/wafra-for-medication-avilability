"use server";

import { cookies } from "next/headers";
import { isLocale, isTheme, LOCALE_COOKIE, type Locale, THEME_COOKIE, type ThemePref } from "@/i18n/locales";

const YEAR = 60 * 60 * 24 * 365;

/** Stores language and theme in cookies so the next render (and the <html dir>) uses them. */
export async function applyPreferences(prefs: { language?: Locale; theme?: ThemePref }) {
  const store = await cookies();
  if (isLocale(prefs.language)) store.set(LOCALE_COOKIE, prefs.language, { path: "/", maxAge: YEAR, sameSite: "lax" });
  if (isTheme(prefs.theme)) store.set(THEME_COOKIE, prefs.theme, { path: "/", maxAge: YEAR, sameSite: "lax" });
}
