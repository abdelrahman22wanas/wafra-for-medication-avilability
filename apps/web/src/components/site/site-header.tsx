"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { NavItem } from "@/components/shell/nav-config";
import { Icon } from "@/components/ui/icon";
import { LanguageToggle } from "@/features/account/language-toggle";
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
    <header className="sticky top-0 z-20 border-b border-border bg-surface max-md:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-8">
        <span className="text-primary">
          <Wordmark href={home} />
        </span>
        <nav aria-label={ts("menu")} className="h-full">
          <ul className="flex h-full">
            {items
              .filter((i) => i !== settings)
              .map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item === active ? "page" : undefined}
                    className={`flex h-full items-center border-b-2 px-3 text-[15px] font-medium ${
                      item === active ? "border-primary text-primary" : "border-transparent text-text-2 hover:text-primary"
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
                className="h-11 w-60 rounded-lg border border-border bg-bg ps-10 pe-3 text-sm placeholder:text-muted"
              />
            </form>
          )}
          <LanguageToggle saveToAccount />
          {settings && (
            <Link
              href={settings.href}
              aria-label={t("settings")}
              aria-current={settings === active ? "page" : undefined}
              className={`inline-flex size-11 items-center justify-center rounded-lg hover:bg-primary-tint ${settings === active ? "bg-primary-tint text-primary" : "text-text-2"}`}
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
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 md:gap-6 md:px-8">
        <span className="text-primary">
          <Wordmark />
        </span>
        {links && (
          <nav aria-label={t("menu")} className="flex gap-6 text-[15px] font-medium text-text-2 max-md:hidden">
            <a href="#how" className="py-3 hover:text-primary">
              {t("how")}
            </a>
            <a href="#pharmacies" className="py-3 hover:text-primary">
              {t("forPharmacies")}
            </a>
          </nav>
        )}
        <div className="ms-auto flex items-center gap-2 md:gap-3">
          <LanguageToggle />
          {links && (
            <Link href="/login" className="inline-flex h-11 items-center rounded-lg px-3 text-[15px] font-semibold text-primary hover:bg-primary-tint">
              {t("signIn")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
