"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Notice, Spinner, StatusChip, TopBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { STATUS_TONE, type StockStatus } from "./medicine-pharmacies";
import type { ReportReason } from "./report-sheet";

type Report = {
  id: string;
  productId: string;
  product: { tradeName: string; tradeNameAr: string | null } | null;
  status: StockStatus;
  reason: ReportReason;
  note: string | null;
  createdAt: string;
};
const STATUSES: StockStatus[] = ["IN_STOCK", "LOW", "OUT"];

/** Open reports: the pharmacist says the record is right, or corrects it (21.5). */
export function ReportsInbox() {
  const t = useTranslations("reports");
  const ts = useTranslations("stock");
  const tc = useTranslations("common");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const [fixing, setFixing] = useState<string | null>(null);
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["pharmacy-reports"], queryFn: () => api<Report[]>("/pharmacy/reports") });
  const resolve = useMutation({
    mutationFn: ({ id, status }: { id: string; status?: StockStatus }) => api(`/pharmacy/reports/${id}/resolve`, { body: { status } }),
    // The stock screen shows the same records.
    onSuccess: () => qc.invalidateQueries(),
  });

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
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
        {resolve.isError && <Notice type="error">{errorText(resolve.error)}</Notice>}
        {data?.length === 0 && (
          <Card>
            <p className="py-5 text-center text-sm text-text-2">{t("empty")}</p>
          </Card>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {data?.map((r) => {
            const busy = resolve.isPending && resolve.variables.id === r.id;
            return (
              <Card key={r.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold">
                    <bdi>{(ar && r.product?.tradeNameAr) || r.product?.tradeName || r.productId}</bdi>
                  </h2>
                  <StatusChip tone="nc">{t("needsCheck")}</StatusChip>
                </div>
                <div>
                  <p className="text-sm font-medium">{t(`reason_${r.reason}`)}</p>
                  {r.note && (
                    <p className="text-sm text-text-2">
                      <bdi>{r.note}</bdi>
                    </p>
                  )}
                  <p className="mt-1 text-xs text-text-2">
                    {format.dateTime(new Date(r.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}
                  </p>
                </div>
                <p className="flex items-center gap-2 text-sm text-text-2">
                  {t("statusNow")} <StatusChip tone={STATUS_TONE[r.status]}>{ts(`status_${r.status}`)}</StatusChip>
                </p>
                {fixing === r.id ? (
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.filter((s) => s !== r.status).map((status) => (
                      <Button key={status} size="md" variant="secondary" disabled={busy} onClick={() => resolve.mutate({ id: r.id, status })}>
                        {ts(`status_${status}`)}
                      </Button>
                    ))}
                    <Button size="md" variant="ghost" disabled={busy} onClick={() => setFixing(null)}>
                      {tc("cancel")}
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="md" loading={busy} onClick={() => resolve.mutate({ id: r.id })}>
                      {t(r.reason === "CLOSED" ? "markReviewed" : "statusIsRight")}
                    </Button>
                    <Button size="md" variant="secondary" disabled={busy} onClick={() => setFixing(r.id)}>
                      {t("changeStatus")}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </main>
  );
}
