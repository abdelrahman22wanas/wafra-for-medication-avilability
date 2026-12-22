"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button, Icon, Input } from "@/components/ui";

export function SearchBar({ value, onChange, onSubmit }: { value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  const t = useTranslations("search");
  return (
    <form
      role="search"
      className="flex items-center gap-2 md:max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Input
        type="search"
        enterKeyHint="search"
        maxLength={80}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("placeholder")}
        aria-label={t("placeholder")}
      />
      <Button type="submit" className="max-md:hidden">
        {t("submit")}
      </Button>
      <Link
        href="/app/scan"
        aria-label={t("scan")}
        className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-field bg-surface text-text hover:bg-primary-tint"
      >
        <Icon name="barcode" size={24} />
      </Link>
    </form>
  );
}
