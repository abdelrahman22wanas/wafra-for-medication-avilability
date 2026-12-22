"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { Button, Card, Notice, Spinner, TopBar } from "@/components/ui";
import { api, ApiError, isOffline } from "@/lib/api";

type Report = { id: string; stockRecordId: string; productId: string; reason: "NOT_THERE"|"WRONG_ITEM"|"CLOSED"; note: string|null; createdAt: string; needsCheck: boolean };
export function ReportsInbox() {
  const t = useTranslations("reports");
  const tc = useTranslations("common");
  const format = useFormatter();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["pharmacy-reports"], queryFn: () => api<Report[]>("/pharmacy/reports") });
  const resolve = useMutation({ mutationFn: (id: string) => api(`/pharmacy/reports/${id}/resolve`, { method: "POST" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["pharmacy-reports"] }) });
  return <div className="flex flex-col gap-4"><TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4">
    {query.isLoading ? <div className="flex items-center gap-2 p-4"><Spinner />{tc("loading")}</div> : query.isError ? <Notice type="error">{query.error instanceof ApiError ? query.error.message : isOffline() ? tc("offline") : tc("error")} <button className="underline" onClick={() => query.refetch()}>{tc("retry")}</button></Notice> : null}
    {resolve.isError && <Notice type="error">{resolve.error instanceof ApiError ? resolve.error.message : isOffline() ? tc("offline") : tc("error")}</Notice>}
    {!query.isLoading && !query.isError && (query.data?.length ? query.data.map(r => <Card key={r.id} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{t(`reason_${r.reason}`)}</p><p className="text-xs text-muted">{format.dateTime(new Date(r.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</p></div><span className="rounded-full bg-nc-bg px-2.5 py-1 text-xs font-semibold text-nc">{t("needsCheck")}</span></div>
      <p className="text-sm text-text-2">{t("record", { id: r.stockRecordId })}</p>{r.note && <p className="text-sm">{r.note}</p>}
      <Button size="md" full loading={resolve.isPending && resolve.variables === r.id} onClick={() => resolve.mutate(r.id)}>{t("resolve")}</Button>
    </Card>) : <Card><p className="py-5 text-center text-sm text-text-2">{t("empty")}</p></Card>)}
  </div>
    </div>;
}
