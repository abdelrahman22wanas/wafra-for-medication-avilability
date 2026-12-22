"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, type ChipTone, Icon, Notice, Spinner, StatusChip } from "@/components/ui";
import { SaveButton } from "@/features/saved-items/save-button";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { ReportSheet } from "./report-sheet";

export type StockStatus = "IN_STOCK" | "LOW" | "OUT";
export const STATUS_TONE: Record<StockStatus, ChipTone> = { IN_STOCK: "in", LOW: "low", OUT: "out" };
type StockRecord = {
  stockRecordId: string;
  pharmacyId: string;
  pharmacyName: string;
  district: string;
  status: StockStatus;
  confirmedAt: string;
  needsCheck: boolean;
};

/** Where this medicine is, with save and report. M4's ranked pharmacy list can take over and reuse ReportSheet. */
export function MedicinePharmacies({ productId }: { productId: string }) {
  const t = useTranslations("reports");
  const ts = useTranslations("stock");
  const tc = useTranslations("common");
  const format = useFormatter();
  const errorText = useErrorText();
  const [reporting, setReporting] = useState<StockRecord | null>(null);
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["stock-records", productId],
    queryFn: () => api<StockRecord[]>(`/reports/records?productId=${encodeURIComponent(productId)}`),
  });

  return (
    <section className="flex flex-col gap-3" aria-labelledby="pharmacies-title">
      <h2 id="pharmacies-title" className="font-semibold">
        {t("pharmacies")}
      </h2>
      {isLoading && (
        <p className="flex items-center gap-2 text-text-2">
          <Spinner />
          {tc("loading")}
        </p>
      )}
      {error && (
        <Notice type="error">
          {errorText(error)}{" "}
          <button className="underline" onClick={() => refetch()}>
            {tc("retry")}
          </button>
        </Notice>
      )}
      {data?.length === 0 && (
        <Card>
          <p className="py-5 text-center text-sm text-text-2">{t("noPharmacies")}</p>
        </Card>
      )}
      {data?.map((r) => (
        <Card key={r.stockRecordId} className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold">
                <bdi>{r.pharmacyName}</bdi>
              </h3>
              <p className="text-sm text-text-2">
                <bdi>{r.district}</bdi>
              </p>
            </div>
            <SaveButton kind="pharmacies" id={r.pharmacyId} name={r.pharmacyName} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip tone={STATUS_TONE[r.status]}>{ts(`status_${r.status}`)}</StatusChip>
            {r.needsCheck && <StatusChip tone="nc">{t("needsCheck")}</StatusChip>}
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-text-2">
              {t("confirmedAt", { time: format.dateTime(new Date(r.confirmedAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }) })}
            </p>
            <Button size="md" variant="ghost" className="shrink-0" aria-label={t("reportFor", { name: r.pharmacyName })} onClick={() => setReporting(r)}>
              <Icon name="flag" size={18} />
              {t("report")}
            </Button>
          </div>
        </Card>
      ))}
      {reporting && <ReportSheet stockRecordId={reporting.stockRecordId} pharmacyName={reporting.pharmacyName} onClose={() => setReporting(null)} />}
    </section>
  );
}
