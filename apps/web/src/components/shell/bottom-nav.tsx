"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import type { NavItem } from "./nav-config";

/** Patient bottom nav and pharmacy tab bar (same component, different items). */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const active = items
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <nav
      aria-label={t("home")}
      className="md:hidden fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-md justify-between px-2 pt-1.5 pb-2">
        {items.map((item) => {
          const on = item === active;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${on ? "text-primary" : "text-muted"}`}
              >
                <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? "bg-primary-tint" : ""}`}>
                  <Icon name={item.icon} size={22} />
                </span>
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
