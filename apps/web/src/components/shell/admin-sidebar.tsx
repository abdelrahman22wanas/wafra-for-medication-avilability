"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { Wordmark } from "@/components/site/wordmark";
import { LanguageToggle } from "@/features/account/language-toggle";
import { ThemeToggle } from "@/features/account/theme-toggle";
import { api } from "@/lib/api";
import { ADMIN_NAV } from "./nav-config";

export function AdminSidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");
  const ts = useTranslations("settings");

  return (
    <aside className="flex shrink-0 flex-col bg-sea px-4 py-3 text-on-sea lg:sticky lg:top-0 lg:h-dvh lg:w-62 lg:py-6">
      <div className="px-2">
        <Wordmark href="/admin/approvals" />
        <p className="text-sm opacity-80">{t("portal")}</p>
      </div>
      <nav aria-label={t("portal")} className="mt-3 lg:mt-8">
        <ul className="flex gap-1 overflow-x-auto lg:flex-col">
          {ADMIN_NAV.map((item) => {
            const on = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition ${
                    on ? "bg-white/15" : "opacity-85 hover:bg-white/10"
                  }`}
                >
                  <Icon name={item.icon} size={18} />
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex items-center gap-4 px-2 text-sm max-lg:mt-2 lg:mt-auto lg:flex-col lg:items-start lg:gap-3">
        <p className="truncate opacity-80 max-lg:hidden">{name}</p>
        <div className="flex items-center lg:-ms-3 [&_button]:hover:bg-white/10">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <button
          type="button"
          onClick={async () => {
            await api("/auth/logout", { method: "POST" }).catch(() => {});
            router.replace("/admin/login");
            router.refresh();
          }}
          className="flex h-10 items-center gap-2 rounded-xl opacity-85 hover:opacity-100"
        >
          <Icon name="logout" size={18} />
          {ts("logout")}
        </button>
      </div>
    </aside>
  );
}
