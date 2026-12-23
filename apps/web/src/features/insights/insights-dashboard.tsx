"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { buttonClass, Card, Field, Input, Notice, Spinner, TopBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { type Counts, PeriodCharts, ShortageBars } from "./shortage-charts";

type Insights = {
  from: string;
  to: string;
  outNow: number;
  lowNow: number;
  totalReports: number;
  byReason: { reason: string; count: number }[];
  byDistrict: (Counts & { district: string })[];
  /** The worst ones only; medicinesShort counts them all. */
  byMedicine: (Counts & { productId: string; product: { tradeName: string; tradeNameAr: string | null } | null })[];
  medicinesShort: number;
  unit: "day" | "month";
  byPeriod: (Counts & { period: string })[];
  districts: string[];
};

export function InsightsDashboard() {
  const t = useTranslations("insights");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const format = useFormatter();
  const ar = useLocale() === "ar";
  const day = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium", timeZone: "Africa/Cairo" });
  const [district, setDistrict] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const query = useQuery({ queryKey: ["admin-insights", district, from, to], placeholderData: keepPreviousData, queryFn: () => {
    const p = new URLSearchParams(); if (district) p.set("district", district); if (from) p.set("from", from); if (to) p.set("to", to);
    return api<Insights>(`/admin/insights?${p.toString()}`);
  }});
  const exportParams = new URLSearchParams(); if (district) exportParams.set("district", district); if (from) exportParams.set("from", from); if (to) exportParams.set("to", to);
  return <div className="flex flex-col gap-6"><TopBar title={t("title")} />
    <Card className="grid gap-4 sm:grid-cols-3">
      <Field label={t("district")}><select value={district} onChange={e=>setDistrict(e.target.value)} className="h-12 rounded-xl border border-field bg-surface px-3"><option value="">{t("allDistricts")}</option>{(query.data?.districts ?? []).map(d=><option key={d} value={d}>{d}</option>)}</select></Field>
      <Field label={t("from")}><Input type="date" value={from} onChange={e=>setFrom(e.target.value)} /></Field>
      <Field label={t("to")}><Input type="date" value={to} onChange={e=>setTo(e.target.value)} /></Field>
    </Card>
    {query.isLoading ? <div className="flex items-center gap-2"><Spinner />{tc("loading")}</div> : query.isError ? <Notice type="error">{errorText(query.error)} <button className="underline" onClick={()=>query.refetch()}>{tc("retry")}</button></Notice> : null}
    {query.data && (
      <div className={`flex flex-col gap-6 ${query.isPlaceholderData ? "opacity-60" : ""}`}>
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              [t("outNow"), query.data.outNow, t("now")],
              [t("lowNow"), query.data.lowNow, t("now")],
              [t("totalReports"), query.data.totalReports, `${day(query.data.from)} – ${day(query.data.to)}`],
            ] as const
          ).map(([label, value, note]) => (
            <Card key={label}>
              <p className="text-sm text-text-2">{label}</p>
              <p className="mt-1 text-3xl font-bold">{format.number(value)}</p>
              <p className="mt-1 text-xs text-text-2">{note}</p>
            </Card>
          ))}
        </div>
        <ShortageBars title={t("byDistrict")} first={t("district")} rows={query.data.byDistrict.map((r) => ({ ...r, id: r.district, label: r.district }))} />
        <ShortageBars
          title={t("byMedicine")}
          note={query.data.medicinesShort > query.data.byMedicine.length ? t("topMedicines", { shown: query.data.byMedicine.length, total: query.data.medicinesShort }) : undefined}
          first={t("medicine")}
          rows={query.data.byMedicine.map((r) => ({ ...r, id: r.productId, label: (ar && r.product?.tradeNameAr) || r.product?.tradeName || r.productId }))}
        />
        <PeriodCharts rows={query.data.byPeriod} unit={query.data.unit} />
        <Card className="flex flex-col gap-4">
          <h2 className="font-semibold">{t("byReason")}</h2>
          {query.data.byReason.length ? (
            query.data.byReason.map((row) => (
              <div key={row.reason} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0">
                <span className="text-sm">{t(`reason_${row.reason}`)}</span>
                <strong className="tabular-nums">{format.number(row.count)}</strong>
              </div>
            ))
          ) : (
            <p className="text-sm text-text-2">{t("empty")}</p>
          )}
        </Card>
        <a href={`/api/admin/insights/export.csv?${exportParams.toString()}`} download className={buttonClass()}>
          {t("export")}
        </a>
      </div>
    )}
  </div>;
}
