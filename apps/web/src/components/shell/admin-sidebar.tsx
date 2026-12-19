"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { LanguageToggle } from "@/features/account/language-toggle";
import { api } from "@/lib/api";
import { ADMIN_NAV } from "./nav-config";

export function AdminSidebar({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("nav");
  const ts = useTranslations("settings");

  return (
    <aside className="sticky top-0 flex h-dvh w-62 shrink-0 flex-col bg-primary px-4 py-6 text-on-primary">
      <div className="flex items-center gap-3 px-2">
        <span className="size-10 rounded-xl bg-accent" aria-hidden />
        <div>
          <p className="font-bold">Wafra</p>
          <p className="text-xs opacity-80">{t("portal")}</p>
        </div>
      </div>
      <nav className="mt-8">
        <ul className="flex flex-col gap-1">
          {ADMIN_NAV.map((item) => {
            const on = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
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
      <div className="mt-auto flex flex-col gap-3 px-2 text-sm">
        <p className="truncate opacity-80">{name}</p>
        <div className="text-text">
          <LanguageToggle />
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
