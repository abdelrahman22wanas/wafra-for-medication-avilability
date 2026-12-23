"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink, Card, type ChipTone, Icon, StatusChip } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { SaveButton } from "@/features/saved-items/save-button";
import { api } from "@/lib/api";
import { ConfirmedAgo } from "./confirmed-ago";
import { ReportSheet } from "./report-sheet";

export type StockStatus = "IN_STOCK" | "LOW" | "OUT";
export const STATUS_TONE: Record<StockStatus, ChipTone> = { IN_STOCK: "in", LOW: "low", OUT: "out" };
export type StockRecord = {
  stockRecordId: string;
  pharmacyId: string;
  pharmacyName: string;
  district: string;
  address: string;
  latitude: number;
  longitude: number;
  status: StockStatus;
  confirmedAt: string;
  isOpenNow: boolean;
  freshness: "FRESH" | "UNCONFIRMED";
  needsCheck: boolean;
};

const SHOWN = 5;

/** Best first, as the API ranks them. */
export const useStockRecords = (productId: string) =>
  useQuery({
    queryKey: ["stock-records", productId],
    queryFn: () => api<StockRecord[]>(`/reports/records?productId=${encodeURIComponent(productId)}`),
  });

/** "In stock at 3 pharmacies (1 needs check)". */
export function StockCount({ records }: { records: StockRecord[] }) {
  const t = useTranslations("search");
  const inStock = records.filter((r) => r.status === "IN_STOCK");
  const needsCheck = inStock.filter((r) => r.needsCheck).length;
  return (
    <p className={inStock.length ? "text-sm font-semibold text-in" : "text-sm text-text-2"}>
      {inStock.length ? t("inStockAt", { count: inStock.length, needsCheck }) : t("noneInStock")}
    </p>
  );
}

/** The best few pharmacies on the medicine's page, and the way to all of them. */
export function MedicinePharmacies({ productId }: { productId: string }) {
  const t = useTranslations("reports");
  const query = useStockRecords(productId);
  const { data } = query;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="pharmacies-title">
      <h2 id="pharmacies-title" className="type-section">
        {t("pharmacies")}
      </h2>
      <LoadState query={query} />
      {data?.length === 0 && (
        <Card>
          <p className="py-5 text-center text-sm text-text-2">{t("noPharmacies")}</p>
        </Card>
      )}
      {!!data?.length && (
        <>
          <StockCount records={data} />
          <PharmacyRows rows={data.slice(0, SHOWN)} medicineId={productId} />
          <ButtonLink href={`/app/medicine/${encodeURIComponent(productId)}/pharmacies`} variant="secondary">
            <Icon name="map-pin" size={18} />
            {t("seeAll", { count: data.length })}
          </ButtonLink>
        </>
      )}
    </section>
  );
}

/** Pharmacies with one medicine: open the pharmacy, reserve, report or save. */
export function PharmacyRows<T extends StockRecord>({ rows, medicineId, distance }: { rows: T[]; medicineId: string; distance?: (row: T) => string | null }) {
  const t = useTranslations("reports");
  const to = useTranslations("orders");
  const ts = useTranslations("stock");
  const tp = useTranslations("pharmacy");
  const [reporting, setReporting] = useState<StockRecord | null>(null);
  return (
    <>
      <ul className="divide-y divide-border rounded-2xl bg-surface">
        {rows.map((r) => (
          <li key={r.stockRecordId} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 p-4 md:grid-cols-[1fr_12.25rem_6rem_auto_auto] md:gap-x-3 md:px-5">
            <div className="min-w-0">
              <h3 className="font-semibold">
                <Link href={`/app/pharmacy/${r.pharmacyId}`} className="text-primary underline-offset-2 hover:underline">
                  <bdi>{r.pharmacyName}</bdi>
                </Link>
              </h3>
              <p className="text-sm text-text-2">
                <bdi>{r.district}</bdi>
              </p>
              <p className="flex flex-wrap gap-x-3 text-xs text-text-2">
                <span className={r.isOpenNow ? "font-semibold text-in" : undefined}>{tp(r.isOpenNow ? "open" : "closed")}</span>
                {distance?.(r) && <span>{distance(r)}</span>}
              </p>
            </div>
            <div className="max-md:order-last max-md:col-span-2">
              <div className="flex flex-wrap gap-2">
                <StatusChip tone={STATUS_TONE[r.status]}>{ts(`status_${r.status}`)}</StatusChip>
                {r.needsCheck && <StatusChip tone="nc">{t("needsCheck")}</StatusChip>}
              </div>
              <ConfirmedAgo at={r.confirmedAt} className="mt-1.5" />
              {r.freshness === "UNCONFIRMED" && <p className="text-xs font-semibold text-low">{t("stale")}</p>}
            </div>
            {/* The empty cell keeps the columns in line when a pharmacy has run out. */}
            <div className={r.status === "OUT" ? "max-md:hidden" : "max-md:order-last max-md:col-span-2"}>
              {r.status !== "OUT" && (
                <ButtonLink size="md" full href={`/app/checkout?medicine=${encodeURIComponent(medicineId)}&record=${encodeURIComponent(r.stockRecordId)}`}>
                  {to("reserve")}
                  <span className="sr-only">: {r.pharmacyName}</span>
                </ButtonLink>
              )}
            </div>
            <div className="flex items-center justify-end max-md:col-start-2 md:contents">
              <Button size="md" variant="ghost" className="max-md:!px-3" aria-label={t("reportFor", { name: r.pharmacyName })} onClick={() => setReporting(r)}>
                <Icon name="flag" size={18} />
                <span className="max-md:sr-only">{t("report")}</span>
              </Button>
              <SaveButton kind="pharmacies" id={r.pharmacyId} name={r.pharmacyName} />
            </div>
          </li>
        ))}
      </ul>
      {reporting && <ReportSheet stockRecordId={reporting.stockRecordId} about={reporting.pharmacyName} onClose={() => setReporting(null)} />}
    </>
  );
}
