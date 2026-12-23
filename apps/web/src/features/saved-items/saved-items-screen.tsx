"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, ButtonLink, Card, Notice, Spinner, StatusChip, TopBar } from "@/components/ui";
import { UndoBar } from "@/components/ui/undo-bar";
import { useErrorText } from "@/lib/use-error-text";
import { type SavedKind, useSaved, useSaveItem } from "./use-saved";

/** Saved medicines and pharmacies with their availability now (23.2 to 23.4). */
export function SavedItemsScreen() {
  const t = useTranslations("saved");
  const tc = useTranslations("common");
  const ar = useLocale() === "ar";
  const errorText = useErrorText();
  const [tab, setTab] = useState<SavedKind>("medicines");
  const { data, error, isLoading, refetch } = useSaved();
  const change = useSaveItem();
  const [removed, setRemoved] = useState<{ kind: SavedKind; id: string; name: string } | null>(null);
  const clearRemoved = useCallback(() => setRemoved(null), []);

  const rows =
    tab === "medicines"
      ? data?.medicines.map((m) => ({
          id: m.productId,
          name: (ar && m.product?.tradeNameAr) || m.product?.tradeName || m.productId,
          detail: null,
          href: `/app/medicine/${encodeURIComponent(m.productId)}`,
          tone: m.inStock ? ("in" as const) : m.low ? ("low" as const) : ("out" as const),
          status: m.inStock ? t("inStockAt", { count: m.inStock, needsCheck: m.needsCheck }) : m.low ? t("lowAt", { count: m.low }) : t("notAvailable"),
        }))
      : data?.pharmacies.map((p) => ({
          id: p.pharmacyId,
          name: p.pharmacy.name,
          detail: p.pharmacy.district,
          href: p.pharmacy.status === "APPROVED" ? `/app/pharmacy/${p.pharmacyId}` : null,
          tone: p.pharmacy.status !== "APPROVED" ? ("unc" as const) : p.inStock ? ("in" as const) : ("out" as const),
          status: p.pharmacy.status !== "APPROVED" ? t("pharmacyUnavailable") : t("medicinesInStock", { count: p.inStock }),
        }));

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-sunken p-1 md:w-96">
          {(["medicines", "pharmacies"] as const).map((kind) => (
            <button
              key={kind}
              aria-pressed={tab === kind}
              onClick={() => setTab(kind)}
              className={`min-h-11 rounded-full text-sm font-semibold ${tab === kind ? "bg-surface shadow-sm" : "text-text-2"}`}
            >
              {t(kind)} {data && `(${data[kind].length})`}
            </button>
          ))}
        </div>
        {change.isError && <Notice type="error">{errorText(change.error)}</Notice>}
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
        {rows?.length === 0 && (
          <Card className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="max-w-sm text-sm text-text-2">{t(tab === "medicines" ? "emptyMedicines" : "emptyPharmacies")}</p>
            <ButtonLink href={tab === "medicines" ? "/app" : "/app/pharmacies"}>{t(tab === "medicines" ? "find" : "findPharmacy")}</ButtonLink>
          </Card>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {rows?.map((r) => (
            <Card key={r.id} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-col items-start gap-1.5">
                {r.href ? (
                  <Link href={r.href} className="font-semibold text-primary underline-offset-2 hover:underline">
                    <bdi>{r.name}</bdi>
                  </Link>
                ) : (
                  <p className="font-semibold">
                    <bdi>{r.name}</bdi>
                  </p>
                )}
                {r.detail && (
                  <p className="text-sm text-text-2">
                    <bdi>{r.detail}</bdi>
                  </p>
                )}
                <StatusChip tone={r.tone} wrap>{r.status}</StatusChip>
              </div>
              <Button
                variant="ghost"
                size="md"
                aria-label={t("removeItem", { name: r.name })}
                loading={change.isPending && change.variables.id === r.id}
                onClick={() => change.mutate({ kind: tab, id: r.id, save: false }, { onSuccess: () => setRemoved({ kind: tab, id: r.id, name: r.name }) })}
              >
                {t("remove")}
              </Button>
            </Card>
          ))}
        </div>
      </div>
      {removed && (
        <UndoBar
          key={removed.id}
          text={t("removed", { name: removed.name })}
          action={t("undo")}
          loading={change.isPending && change.variables.save}
          onUndo={() => change.mutate({ kind: removed.kind, id: removed.id, save: true }, { onSuccess: clearRemoved })}
          onDone={clearRemoved}
        />
      )}
    </main>
  );
}
