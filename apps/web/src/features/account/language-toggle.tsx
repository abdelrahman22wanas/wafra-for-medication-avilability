"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Icon } from "@/components/ui";
import { api } from "@/lib/api";
import { applyPreferences } from "@/lib/preferences";

/** Pill that flips Arabic ↔ English. Saves to the account too when signed in. */
export function LanguageToggle({ saveToAccount = false }: { saveToAccount?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("login");
  const [pending, start] = useTransition();
  const next = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          if (saveToAccount) await api("/me/preferences", { method: "PUT", body: { language: next } }).catch(() => {});
          await applyPreferences({ language: next });
        })
      }
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-medium disabled:opacity-60"
    >
      <Icon name="globe" size={16} />
      {t("switchLanguage")}
    </button>
  );
}
