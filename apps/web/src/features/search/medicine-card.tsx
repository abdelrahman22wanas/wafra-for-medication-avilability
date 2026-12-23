"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { Availability, MedicineSummary } from "@wafra/shared";
import { Card, IconTile } from "@/components/ui";

/** Strength, form and pack size, so two packs of the same medicine can be told apart. */
export function MedicineFacts({ m }: { m: MedicineSummary }) {
  const t = useTranslations("medicine");
  return (
    <span className="flex flex-wrap gap-x-3 text-xs text-muted">
      {[m.strength, m.form && t(`forms.${m.form}`), m.packSize && t("pack", { size: m.packSize })].filter(Boolean).map((fact, i) => (
        <bdi key={i}>{fact}</bdi>
      ))}
    </span>
  );
}

/** "In stock at 3 pharmacies (1 needs check)", or nothing. */
export function StockLine({ availability: a }: { availability: Availability }) {
  const t = useTranslations("search");
  return a.inStockCount > 0 && <p className="mt-1 text-sm font-semibold text-in">{t("inStockAt", { count: a.inStockCount, needsCheck: a.needsCheckCount })}</p>;
}

/** Name in the current language first, the other language under it. */
export function MedicineInfo({ m, children }: { m: MedicineSummary; children?: React.ReactNode }) {
  const ar = useLocale() === "ar";
  return (
    <Card className="flex h-full items-start gap-3 transition-colors group-hover:border-primary">
      <IconTile name="pill" />
      <div className="min-w-0 flex-1 text-start">
        <p className="font-semibold">{ar ? m.nameAr : m.nameEn}</p>
        <p className="text-sm text-text-2">
          <bdi>{ar ? m.nameEn : m.nameAr}</bdi>
        </p>
        <MedicineFacts m={m} />
        {children}
      </div>
    </Card>
  );
}

export function MedicineCard({ m, children }: { m: MedicineSummary; children?: React.ReactNode }) {
  return (
    <Link href={`/app/medicine/${m.id}`} className="group block scroll-reveal rounded-2xl">
      <MedicineInfo m={m}>{children}</MedicineInfo>
    </Link>
  );
}
