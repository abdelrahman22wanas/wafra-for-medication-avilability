import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** A page's browser-tab title from the message files: `export const generateMetadata = pageTitle("stock.title")`. */
export function pageTitle(key: string) {
  return async (): Promise<Metadata> => ({ title: (await getTranslations())(key) });
}
