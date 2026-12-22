"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Icon } from "@/components/ui";
import { api } from "@/lib/api";
import { applyPreferences } from "@/lib/preferences";

/** Switches light ↔ dark at once, then remembers it. Settings also offers "Same as device". */
export function ThemeToggle({ saveToAccount = false, className = "" }: { saveToAccount?: boolean; className?: string }) {
  const t = useTranslations("settings");
  const [pending, start] = useTransition();

  function toggle() {
    if (pending) return;
    const root = document.documentElement;
    const before = root.dataset.theme;
    const dark = before === "dark" || (before === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const theme = dark ? "light" : "dark";
    root.dataset.theme = theme;
    start(async () => {
      try {
        if (saveToAccount) await api("/me/preferences", { method: "PUT", body: { theme } }).catch(() => {});
        await applyPreferences({ theme });
      } catch {
        root.dataset.theme = before; // not saved, so do not pretend it was
      }
    });
  }

  // The server cannot know the device's theme, so both states are rendered and CSS shows the right one.
  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-primary-tint ${className}`}
    >
      <span className="dark:hidden">
        <Icon name="moon" label={t("toDark")} />
      </span>
      <span className="hidden dark:inline">
        <Icon name="sun" label={t("toLight")} />
      </span>
    </button>
  );
}
