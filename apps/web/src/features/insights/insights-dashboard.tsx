"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Field, Input, Notice, Spinner, TopBar } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";

type Insights = { from: string; to: string; totalReports: number; byReason: { reason: string; count: number }[]; districts: string[] };
export function InsightsDashboard() {
  const t = useTranslations("insights");
  const tc = useTranslations("common");
  const format = useFormatter();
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
      <Field label={t("district")}><select value={district} onChange={e=>setDistrict(e.target.value)} className="h-12 rounded-xl border border-border bg-surface px-3"><option value="">{t("allDistricts")}</option>{(query.data?.districts ?? []).map(d=><option key={d} value={d}>{d}</option>)}</select></Field>
      <Field label={t("from")}><Input type="date" value={from} onChange={e=>setFrom(e.target.value)} /></Field>
      <Field label={t("to")}><Input type="date" value={to} onChange={e=>setTo(e.target.value)} /></Field>
    </Card>
    {query.isLoading ? <div className="flex items-center gap-2"><Spinner />{tc("loading")}</div> : query.isError ? <Notice type="error">{query.error instanceof ApiError ? query.error.message : isOffline() ? tc("offline") : tc("error")} <button className="underline" onClick={()=>query.refetch()}>{tc("retry")}</button></Notice> : null}
    {query.data && <><Card><p className="text-sm text-text-2">{t("totalReports")}</p><p className="mt-1 text-3xl font-bold tabular-nums">{query.data.totalReports}</p><p className="mt-1 text-xs text-muted">{day(query.data.from)} – {day(query.data.to)}</p></Card>
      <Card className="flex flex-col gap-4"><h2 className="font-semibold">{t("byReason")}</h2>{query.data.byReason.length ? query.data.byReason.map(row=><div key={row.reason} className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0"><span className="text-sm">{t(`reason_${row.reason}`)}</span><strong className="tabular-nums">{row.count}</strong></div>) : <p className="text-sm text-text-2">{t("empty")}</p>}</Card>
      <Button full onClick={()=>window.open(`/api/admin/insights/export.csv?${exportParams.toString()}`, "_blank", "noopener,noreferrer")}>{t("export")}</Button>
    </>}
  </div>;
}
