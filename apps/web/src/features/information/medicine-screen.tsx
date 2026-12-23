"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { MedicineDetails } from "@wafra/shared";
import { ButtonLink, Card, Notice, Spinner, TopBar } from "@/components/ui";
import { Alternatives } from "@/features/catalogue/alternatives";
import { MedicinePharmacies } from "@/features/reports/medicine-pharmacies";
import { SaveButton } from "@/features/saved-items/save-button";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

/** Medicine facts (S6). Shows information only, never dosage or medical advice. */
export function MedicineScreen({ id }: { id: string }) {
  const t = useTranslations("medicine");
  const tc = useTranslations("common");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  const errorText = useErrorText();
  const {
    data: m,
    error,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["medicine", id],
    queryFn: () => api<MedicineDetails>(`/medicines/${encodeURIComponent(id)}`),
  });

  const facts: [string, string | null | undefined | false][] = m
    ? [
        [t("strength"), m.strength],
        [t("form"), m.form && t(`forms.${m.form}`)],
        [t("packSize"), m.packSize],
        [t("ingredients"), m.activeIngredients.join(", ")],
        [t("manufacturer"), m.manufacturer],
        [t("prescription"), m.prescriptionRequired === null ? t("askPharmacist") : !m.prescriptionRequired && t("notNeeded")],
        [t("barcode"), m.barcode],
        [
          t("referencePrice"),
          m.referencePrice && format.number(m.referencePrice.amountPiastres / 100, { style: "currency", currency: m.referencePrice.currency }),
        ],
      ]
    : [];

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={m ? (ar ? m.nameAr : m.nameEn) : t("title")} back="/app" backLabel={tc("back")} />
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
        {m && (
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[22rem_1fr] lg:items-start">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-text-2">
                  <bdi>{ar ? m.nameEn : m.nameAr}</bdi>
                </p>
                <SaveButton kind="medicines" id={m.id} name={ar ? m.nameAr : m.nameEn} />
              </div>
              {m.prescriptionNotice && <Notice type="medical">{t("prescriptionRequired")}</Notice>}
              {m.uses.length > 0 && (
                <Card>
                  <h2 className="text-sm text-text-2">{t("usedFor")}</h2>
                  <ul className="mt-1 flex flex-col gap-1 font-semibold">
                    {m.uses.map((use) => (
                      <li key={use}>{t(`uses.${use}`)}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm text-text-2">{t("usesNote")}</p>
                </Card>
              )}
              <Card>
                <dl className="divide-y divide-border">
                  {facts
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
                        <dt className="text-sm text-text-2">{label}</dt>
                        <dd className="text-end text-sm font-semibold">
                          <bdi>{value}</bdi>
                        </dd>
                      </div>
                    ))}
                </dl>
              </Card>
              {m.referencePrice && <Notice>{t("priceNotice")}</Notice>}
              {/* M5's alerts screen opens with this medicine ready to follow. */}
              <ButtonLink href={`/app/alerts?follow=${encodeURIComponent(m.id)}`} variant="secondary" full>
                {t("follow")}
              </ButtonLink>
            </div>
            <MedicinePharmacies productId={m.id} />
            <div className="lg:col-span-2">
              <Alternatives productId={m.id} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
