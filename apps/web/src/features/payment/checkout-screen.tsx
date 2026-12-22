"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MedicineDetails } from "@wafra/shared";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink, Card, Notice, StatusChip, TopBar } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { STATUS_TONE, useStockRecords } from "@/features/reports/medicine-pharmacies";
import { api } from "@/lib/api";
import { useOrderErrorText } from "./order-card";

const QUANTITIES = [1, 2, 3];

/** Reserve one medicine at one pharmacy (S13). The patient pays at the pharmacy until Paymob is added. */
export function CheckoutScreen({ medicineId, recordId }: { medicineId: string; recordId: string }) {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const tm = useTranslations("medicine");
  const ts = useTranslations("stock");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  const errorText = useOrderErrorText();
  const router = useRouter();
  const qc = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const medicine = useQuery({ queryKey: ["medicine", medicineId], queryFn: () => api<MedicineDetails>(`/medicines/${encodeURIComponent(medicineId)}`) });
  const records = useStockRecords(medicineId);
  const reserve = useMutation({
    mutationFn: () => api<{ id: string }>("/orders", { body: { stockRecordId: recordId, quantity } }),
    onSuccess: ({ id }) => {
      void qc.invalidateQueries({ queryKey: ["orders"] });
      router.replace(`/app/orders/${id}?new=1`);
    },
  });
  const m = medicine.data;
  const r = records.data?.find((x) => x.stockRecordId === recordId);
  const price = m?.referencePrice;

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("sheetTitle")} back={`/app/medicine/${encodeURIComponent(medicineId)}`} backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        <LoadState query={medicine} />
        <LoadState query={records} />
        {records.data && (!r || r.status === "OUT") && (
          <Card className="flex flex-col items-start gap-4">
            <p>{t("error_NOT_IN_STOCK")}</p>
            <ButtonLink href={`/app/medicine/${encodeURIComponent(medicineId)}/pharmacies`}>{t("otherPharmacies")}</ButtonLink>
          </Card>
        )}
        {m && r && r.status !== "OUT" && (
          <form
            className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-12"
            onSubmit={(e) => {
              e.preventDefault();
              reserve.mutate();
            }}
          >
            <div className="flex flex-col gap-5">
              <Card>
                <h2 className="text-lg font-semibold">
                  <bdi>{ar ? m.nameAr : m.nameEn}</bdi>
                </h2>
                <p className="mt-3 font-semibold">
                  <bdi>{r.pharmacyName}</bdi>
                </p>
                <p className="mb-3 text-sm text-text-2">
                  <bdi>{r.address}</bdi>, <bdi>{r.district}</bdi>
                </p>
                <StatusChip tone={STATUS_TONE[r.status]}>{ts(`status_${r.status}`)}</StatusChip>
              </Card>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-text-2">{t("howMany")}</legend>
                <div className="grid grid-cols-3 gap-2 md:max-w-md">
                  {QUANTITIES.map((n) => (
                    <label
                      key={n}
                      className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-sm font-semibold has-checked:border-primary has-checked:bg-primary-tint has-checked:text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary"
                    >
                      <input type="radio" name="quantity" value={n} checked={quantity === n} onChange={() => setQuantity(n)} className="sr-only" />
                      {t("packs", { count: n })}
                    </label>
                  ))}
                </div>
              </fieldset>
              {m.prescriptionRequired === true ? <Notice type="medical">{t("prescriptionNotice")}</Notice> : <p className="text-sm text-text-2">{t("prescriptionNotice")}</p>}
            </div>
            <Card className="flex flex-col gap-4">
              {price && (
                <p className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-text-2">{tm("referencePrice")}</span>
                  <span className="text-xl font-bold">
                    {format.number((price.amountPiastres * quantity) / 100, { style: "currency", currency: price.currency })}
                  </span>
                </p>
              )}
              <Notice>{t("payNotice")}</Notice>
              {reserve.isError && <Notice type="error">{errorText(reserve.error)}</Notice>}
              <Button type="submit" full loading={reserve.isPending || reserve.isSuccess}>
                {t("reserve")}
              </Button>
            </Card>
          </form>
        )}
      </div>
    </main>
  );
}
