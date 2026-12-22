"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import type { MedicineSummary } from "@wafra/shared";
import { Card, IconTile } from "@/components/ui";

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
        <p className="text-xs text-muted">
          <bdi dir="ltr">{[m.strength, m.form, m.packSize].filter(Boolean).join(", ")}</bdi>
        </p>
        {children}
      </div>
    </Card>
  );
}

export function MedicineCard({ m, children }: { m: MedicineSummary; children?: React.ReactNode }) {
  return (
    <Link href={`/app/medicine/${m.id}`} className="group block rounded-2xl">
      <MedicineInfo m={m}>{children}</MedicineInfo>
    </Link>
  );
}
