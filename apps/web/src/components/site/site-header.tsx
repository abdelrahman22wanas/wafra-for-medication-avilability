"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { NavItem } from "@/components/shell/nav-config";
import { Icon } from "@/components/ui/icon";
import { LanguageToggle } from "@/features/account/language-toggle";
import { ThemeToggle } from "@/features/account/theme-toggle";
import { Wordmark } from "./wordmark";

/** Header of the signed-in areas on tablets and desktops. Phones use BottomNav instead. */
export function AppHeader({ items, home, search = false }: { items: NavItem[]; home: string; search?: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const ts = useTranslations("site");
  const active = items.filter((i) => pathname === i.href || pathname.startsWith(i.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
  const settings = items.find((i) => i.label === "settings");
  // The home and search pages have their own, larger search box.
  const showSearch = search && pathname !== home && !pathname.startsWith(`${home}/search`);

  return (
    <header className="sticky top-0 z-20 bg-surface max-md:hidden">
      <div className="mx-auto flex h-16 max-w-[75rem] items-center gap-6 px-8">
        <span className="text-primary">
          <Wordmark href={home} />
        </span>
        <nav aria-label={ts("menu")}>
          <ul className="flex gap-1">
            {items
              .filter((i) => i !== settings)
              .map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item === active ? "page" : undefined}
                    className={`flex h-11 items-center rounded-full px-3 text-sm font-semibold lg:px-4 ${
                      item === active ? "bg-primary-tint text-primary-strong" : "text-text hover:bg-sunken"
                    }`}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-3">
          {showSearch && (
            <form action={`${home}/search`} role="search" className="relative max-lg:hidden">
              <Icon name="search" size={18} className="pointer-events-none absolute start-3 top-3 text-muted" />
              <input
                name="q"
                type="search"
                required
                maxLength={80}
                aria-label={ts("searchLabel")}
                placeholder={ts("searchLabel")}
                className="h-11 w-60 rounded-full border border-field bg-surface ps-10 pe-4 text-sm placeholder:text-muted"
              />
            </form>
          )}
          <ThemeToggle saveToAccount />
          <LanguageToggle saveToAccount />
          {settings && (
            <Link
              href={settings.href}
              aria-label={t("settings")}
              aria-current={settings === active ? "page" : undefined}
              className={`inline-flex size-11 items-center justify-center rounded-full hover:bg-primary-tint ${settings === active ? "bg-primary-tint text-primary" : "text-text-2"}`}
            >
              <Icon name="settings" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/** Header of the pages anyone can open. */
export function PublicHeader({ links = false }: { links?: boolean }) {
  const t = useTranslations("site");
  return (
    <header className="bg-surface">
      <div className="mx-auto flex h-16 max-w-[75rem] items-center gap-2 px-5 max-[24rem]:px-3 md:gap-6 md:px-8">
        <span className="text-primary max-[24rem]:[&_svg]:hidden">
          <Wordmark />
        </span>
        {links && (
          <nav aria-label={t("menu")} className="flex gap-6 text-sm font-semibold text-text max-md:hidden">
            <a href="#how" className="py-3 hover:text-primary">
              {t("how")}
            </a>
            <a href="#pharmacies" className="py-3 hover:text-primary">
              {t("forPharmacies")}
            </a>
          </nav>
        )}
        <div className="ms-auto flex items-center md:gap-3">
          <ThemeToggle />
          <LanguageToggle />
          {links && (
            <Link href="/login" className="inline-flex h-11 items-center rounded-3xl bg-primary px-5 max-[24rem]:px-4 text-sm font-semibold whitespace-nowrap text-on-primary hover:bg-primary-hover">
              {t("signIn")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
