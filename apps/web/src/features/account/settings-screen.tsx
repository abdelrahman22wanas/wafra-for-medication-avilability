"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { Button, Icon, type IconName, IconTile, Notice } from "@/components/ui";
import type { Locale, ThemePref } from "@/i18n/locales";
import { api, isOffline } from "@/lib/api";
import { applyPreferences } from "@/lib/preferences";
import { ProfileForm } from "./profile-form";

/** Settings for patients and pharmacists (UC2): name, language, theme, policies, logout, delete account. */
export function SettingsScreen({
  name,
  username,
  phone,
  accountLabel,
  theme,
}: {
  name: string | null;
  username: string | null;
  phone: string;
  accountLabel: string;
  theme: ThemePref;
}) {
  const t = useTranslations("settings");
  const tc = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const failed = () => setError(isOffline() ? tc("offline") : tc("error"));

  const save = (prefs: { language?: Locale; theme?: ThemePref }) =>
    start(async () => {
      setError(null);
      try {
        await api("/me/preferences", { method: "PUT", body: prefs });
      } catch {
        // The choice still applies on this device; it just was not saved to the account.
        failed();
      }
      await applyPreferences(prefs);
      router.refresh();
    });

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/");
    router.refresh();
  }

  async function deleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      await api("/me", { method: "DELETE" });
    } catch {
      dialog.current?.close();
      failed();
      setDeleting(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5 px-4 pt-6 md:gap-8 md:px-0 md:pt-0">
      <h1 className="type-title">{t("title")}</h1>
      {error && <Notice type="error">{error}</Notice>}

      <div className="grid items-start gap-5 md:gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-5 md:gap-8">
      {editing ? (
        <div className="rounded-2xl bg-surface p-4">
          <ProfileForm
            name={name ?? ""}
            username={username ?? ""}
            submitLabel={tc("save")}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          />
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
          <IconTile name="user" />
          <div className="min-w-0 flex-1">
            <bdi className="block font-semibold wrap-anywhere">{name}</bdi>
            <span className="block text-sm text-text-2">
              <bdi dir="ltr">@{username}</bdi>
            </span>
            <span className="block text-sm text-text-2">
              {accountLabel}, <bdi dir="ltr">{phone}</bdi>
            </span>
          </div>
          <Button variant="secondary" size="md" onClick={() => setEditing(true)}>
            {t("editProfile")}
          </Button>
        </div>
      )}

      <Group title={t("appearance")}>
        <Row icon="globe" label={t("language")}>
          <Segmented
            value={locale}
            disabled={pending}
            onChange={(v) => save({ language: v as Locale })}
            options={[
              ["ar", "العربية"],
              ["en", "English"],
            ]}
          />
        </Row>
        <Row icon="moon" label={t("theme")}>
          <Segmented
            value={theme}
            disabled={pending}
            onChange={(v) => save({ theme: v as ThemePref })}
            options={[
              ["light", t("themeLight")],
              ["dark", t("themeDark")],
              ["system", t("themeSystem")],
            ]}
          />
        </Row>
      </Group>

        </div>
        <div className="flex flex-col gap-5 md:gap-8">
      <Group title={t("about")}>
        <LinkRow icon="file" label={t("privacy")} href="/policies/privacy" />
        <LinkRow icon="map-pin" label={t("location")} href="/policies/location" />
        <LinkRow icon="file" label={t("terms")} href="/policies/terms" />
      </Group>

      <Group>
        <button type="button" onClick={logout} className="flex min-h-13 w-full items-center gap-3 px-4 text-start">
          <Icon name="logout" className="text-text-2" />
          <span className="flex-1 font-medium">{t("logout")}</span>
        </button>
      </Group>

      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex items-center gap-3 rounded-2xl bg-out-bg px-4 py-3.5 text-start"
      >
        <Icon name="trash" className="text-out" />
        <span>
          <span className="block font-semibold text-out">{t("deleteTitle")}</span>
          <span className="block text-sm text-text-2">{t("deleteBody")}</span>
        </span>
      </button>
        </div>
      </div>

      <dialog
        ref={dialog}
        className="m-auto w-[min(92vw,380px)] rounded-2xl bg-surface p-5 text-text shadow-[var(--shadow-sheet)] backdrop:bg-black/40"
      >
        <h2 className="type-section">{t("deleteConfirmTitle")}</h2>
        <p className="mt-2 text-sm text-text-2">{t("deleteConfirmBody")}</p>
        <div className="mt-5 flex gap-3">
          <Button variant="secondary" size="md" full onClick={() => dialog.current?.close()}>
            {tc("cancel")}
          </Button>
          <Button variant="danger" size="md" full loading={deleting} onClick={deleteAccount}>
            {t("deleteConfirm")}
          </Button>
        </div>
      </dialog>
    </div>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 px-1 text-sm font-semibold text-text-2">{title}</h2>}
      <div className="divide-y divide-border overflow-hidden rounded-2xl bg-surface">{children}</div>
    </section>
  );
}

function Row({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3.5 md:flex-row md:items-center md:justify-between">
      <span className="flex items-center gap-3 font-medium">
        <Icon name={icon} className="text-text-2" />
        {label}
      </span>
      {children}
    </div>
  );
}

function LinkRow({ icon, label, href }: { icon: IconName; label: string; href: string }) {
  return (
    <Link href={href} className="flex min-h-13 items-center gap-3 px-4">
      <Icon name={icon} className="text-text-2" />
      <span className="flex-1 font-medium">{label}</span>
      <Icon name="chevron-right" className="text-muted" />
    </Link>
  );
}

function Segmented({
  value,
  options,
  onChange,
  disabled,
}: {
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" className="flex gap-1 md:w-88 rounded-full bg-sunken p-1">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          disabled={disabled}
          onClick={() => value !== v && onChange(v)}
          className={`h-10 flex-1 rounded-full text-sm font-medium transition ${
            value === v ? "bg-surface text-primary shadow-[var(--shadow-card)]" : "text-text-2"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
