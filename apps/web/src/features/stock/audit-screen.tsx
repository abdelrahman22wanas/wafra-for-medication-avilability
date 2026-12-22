"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Card, type ChipTone, Notice, Spinner, StatusChip, TopBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import type { StockStatus } from "./offline-queue";

interface AuditRow {
  id: string;
  action: "UPDATE" | "CONFIRM" | "UNDO" | "SYNC";
  newStatus: StockStatus;
  createdAt: string;
  productId: string;
  product: { tradeName: string; tradeNameAr: string | null } | null;
}
const TONE: Record<StockStatus, ChipTone> = { IN_STOCK: "in", LOW: "low", OUT: "out" };

/** 17.5 Stock audit log: the last 100 changes. */
export function AuditScreen() {
  const t = useTranslations("stock");
  const tc = useTranslations("common");
  const locale = useLocale();
  const format = useFormatter();
  const errorText = useErrorText();
  const log = useQuery({ queryKey: ["stock", "audit"], queryFn: () => api<AuditRow[]>("/stock/audit") });

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("auditTitle")} back="/pharmacy/stock" backLabel={tc("back")} />
      <div className="flex flex-col gap-3 px-4 md:px-0">
        {log.isLoading ? (
          <p className="flex items-center gap-2 text-text-2">
            <Spinner />
            {tc("loading")}
          </p>
        ) : log.isError ? (
          <Notice type="error">
            {errorText(log.error)}{" "}
            <button className="underline" onClick={() => log.refetch()}>
              {tc("retry")}
            </button>
          </Notice>
        ) : log.data?.length ? (
          log.data.map((row) => (
            <Card key={row.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{(locale === "ar" && row.product?.tradeNameAr) || row.product?.tradeName || row.productId}</p>
                <p className="text-xs text-text-2">
                  {t(`action_${row.action}`)},{" "}
                  {format.dateTime(new Date(row.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}
                </p>
              </div>
              <StatusChip tone={TONE[row.newStatus]}>{t(`status_${row.newStatus}`)}</StatusChip>
            </Card>
          ))
        ) : (
          <Card>
            <p className="py-5 text-center text-sm text-text-2">{t("empty")}</p>
          </Card>
        )}
      </div>
    </main>
  );
}
