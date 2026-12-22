"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, type ChipTone, Input, Notice, Spinner, StatusChip, TopBar } from "@/components/ui";
import { ApiError, isOffline } from "@/lib/api";
import type { StockStatus } from "./offline-queue";
import { useStock } from "./use-stock";

const STATUSES: StockStatus[] = ["IN_STOCK", "LOW", "OUT"];
const TONE: Record<StockStatus, ChipTone> = { IN_STOCK: "in", LOW: "low", OUT: "out" };

/** Two taps to update a medicine: pick it, then pick its status (17.1). */
export function StockScreen() {
  const t = useTranslations("stock");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const s = useStock(debounced);
  const { lastUpdateId, clearUndo } = s;

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  // Undo is offered for 4 seconds (17.2).
  useEffect(() => {
    if (!lastUpdateId) return;
    const id = setTimeout(clearUndo, 4000);
    return () => clearTimeout(id);
  }, [lastUpdateId, clearUndo]);

  const list = debounced ? s.items : s.recent;
  const rows = list.data ?? [];
  const message = (e: Error | null) => (e instanceof ApiError ? e.message : isOffline() ? tc("offline") : tc("error"));
  const failed = s.setStatus.error ?? s.confirm.error ?? s.undo.error;

  return (
    <main className="flex flex-col gap-4 pb-20">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4">
        {!s.online && <Notice type="offline">{t("offlineBanner")}</Notice>}
        <p role="status" className="text-sm text-text-2">
          {s.pending > 0 ? t("pendingSync", { count: s.pending }) : t("synced")}
        </p>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")} type="search" />
        {failed && <Notice type="error">{message(failed)}</Notice>}

        <div className="flex min-h-11 items-center justify-between gap-2">
          <h2 className="font-semibold">{debounced ? t("results") : t("recent")}</h2>
          <Link href="/pharmacy/audit" className="text-sm font-semibold text-primary">
            {t("auditTitle")}
          </Link>
        </div>
        {list.isError ? (
          <Notice type="error">
            {message(list.error)}{" "}
            <button className="underline" onClick={() => list.refetch()}>
              {tc("retry")}
            </button>
          </Notice>
        ) : list.isLoading ? (
          <p className="flex items-center gap-2 text-text-2">
            <Spinner />
            {tc("loading")}
          </p>
        ) : rows.length === 0 ? (
          <Card>
            <p className="py-5 text-center text-sm text-text-2">{t("empty")}</p>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map(({ product, status }) => {
              const open = openId === product.id;
              return (
                <li key={product.id}>
                  <Card>
                    <button
                      className="flex min-h-11 w-full items-center justify-between gap-3 text-start"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? null : product.id)}
                    >
                      <span className="font-semibold">{locale === "ar" ? (product.tradeNameAr ?? product.tradeName) : product.tradeName}</span>
                      {status ? (
                        <StatusChip tone={TONE[status]}>{t(`status_${status}`)}</StatusChip>
                      ) : (
                        <span className="text-xs text-muted">{t("status_NONE")}</span>
                      )}
                    </button>
                    {open && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {STATUSES.map((value) => (
                          <Button
                            key={value}
                            size="md"
                            variant="secondary"
                            onClick={() => {
                              s.setStatus.mutate({ productId: product.id, status: value });
                              setOpenId(null);
                            }}
                          >
                            {t(`status_${value}`)}
                          </Button>
                        ))}
                        {status && (
                          <Button size="md" variant="ghost" loading={s.confirm.isPending} onClick={() => s.confirm.mutate(product.id)}>
                            {t("confirm")}
                          </Button>
                        )}
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {lastUpdateId && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center justify-between rounded-xl border border-border bg-surface px-4 py-2 shadow-lg">
          <span>{t("updated")}</span>
          <Button size="md" variant="ghost" onClick={() => s.undo.mutate(lastUpdateId)}>
            {t("undo")}
          </Button>
        </div>
      )}
    </main>
  );
}
