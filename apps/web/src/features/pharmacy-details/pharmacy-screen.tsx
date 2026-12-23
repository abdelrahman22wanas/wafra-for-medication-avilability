"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass, ButtonLink, Card, Icon, Input, Notice, StatusChip, TopBar } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { ConfirmedAgo } from "@/features/reports/confirmed-ago";
import { STATUS_TONE, type StockStatus } from "@/features/reports/medicine-pharmacies";
import { ReportSheet } from "@/features/reports/report-sheet";
import { SaveButton } from "@/features/saved-items/save-button";
import { api } from "@/lib/api";
import { directionsUrl } from "@/lib/map-links";
import { LazyPharmaciesMap } from "./lazy-map";

type Item = {
  stockRecordId: string;
  productId: string;
  product: { tradeName: string; tradeNameAr: string | null } | null;
  status: StockStatus;
  confirmedAt: string;
  needsCheck: boolean;
};
type Pharmacy = {
  id: string;
  name: string;
  phone: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  isOpenNow: boolean;
  hours: { weekday: number; opensAt: string; closesAt: string; isDuty: boolean }[];
  items: Item[];
};

/** One pharmacy (S7, UC8): where it is, when it opens and what it has. */
export function PharmacyScreen({ id }: { id: string }) {
  const t = useTranslations("pharmacy");
  const tc = useTranslations("common");
  const query = useQuery({ queryKey: ["pharmacy", id], queryFn: () => api<Pharmacy>(`/pharmacies/${encodeURIComponent(id)}`) });
  const p = query.data;
  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={p?.name ?? t("title")} back="/app/pharmacies" backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        <LoadState query={query} />
        {p && <Details p={p} />}
      </div>
    </main>
  );
}

function Details({ p }: { p: Pharmacy }) {
  const t = useTranslations("pharmacy");
  const th = useTranslations("hours");
  const link = buttonClass("secondary", "md");
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[22rem_1fr] lg:items-start">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-2">
            <StatusChip tone={p.isOpenNow ? "in" : "unc"}>{t(p.isOpenNow ? "open" : "closed")}</StatusChip>
            <p className="text-text-2">
              <bdi>{p.address}</bdi>, <bdi>{p.district}</bdi>
            </p>
          </div>
          <SaveButton kind="pharmacies" id={p.id} name={p.name} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <a href={`tel:${p.phone}`} className={link}>
            <Icon name="phone" size={18} />
            {t("call")}
          </a>
          <a href={directionsUrl(p)} target="_blank" rel="noreferrer" className={link}>
            <Icon name="map-pin" size={18} />
            {t("directions")}
          </a>
          <ShareButton name={p.name} />
        </div>
        <LazyPharmaciesMap places={[{ ...p, detail: p.address }]} />
        <Card>
          <h2 className="mb-2 font-semibold">{th("title")}</h2>
          {p.hours.length === 0 ? (
            <p className="text-sm text-text-2">{t("noHours")}</p>
          ) : (
            <dl className="divide-y divide-border text-sm">
              {[6, 0, 1, 2, 3, 4, 5].map((day) => {
                const periods = p.hours.filter((h) => h.weekday === day);
                return (
                  <div key={day} className="flex justify-between gap-4 py-2">
                    <dt className="text-text-2">{th(`day_${day as 0 | 1 | 2 | 3 | 4 | 5 | 6}`)}</dt>
                    <dd className="text-end font-semibold tabular-nums">
                      {periods.length === 0
                        ? th("closed")
                        : periods.map((h) => (
                            <p key={h.opensAt}>
                              <bdi dir="ltr">
                                {h.opensAt} – {h.closesAt}
                              </bdi>
                              {h.isDuty && <span className="font-normal text-text-2"> {th("duty")}</span>}
                            </p>
                          ))}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
        </Card>
      </div>
      <Items items={p.items} pharmacyName={p.name} />
    </div>
  );
}

function ShareButton({ name }: { name: string }) {
  const t = useTranslations("pharmacy");
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // The person closed the share sheet.
    }
  };
  return (
    <Button variant="secondary" size="md" onClick={share}>
      <span role="status">{t(copied ? "copied" : "share")}</span>
    </Button>
  );
}

function Items({ items, pharmacyName }: { items: Item[]; pharmacyName: string }) {
  const t = useTranslations("pharmacy");
  const ar = useLocale() === "ar";
  const [filter, setFilter] = useState("");
  const [reporting, setReporting] = useState<Item | null>(null);
  const name = (i: Item) => (ar && i.product?.tradeNameAr) || i.product?.tradeName || i.productId;
  const text = filter.trim().toLowerCase();
  const shown = items.filter((i) => !text || `${i.product?.tradeName} ${i.product?.tradeNameAr}`.toLowerCase().includes(text));
  // A report never hides a medicine. It moves to its own group until the pharmacy checks it.
  const groups = [
    ["inStock", shown.filter((i) => i.status !== "OUT" && !i.needsCheck)],
    ["needsCheck", shown.filter((i) => i.needsCheck)],
    ["out", shown.filter((i) => i.status === "OUT" && !i.needsCheck)],
  ] as const;

  return (
    <section aria-labelledby="items-title" className="flex min-w-0 flex-col gap-4">
      <h2 id="items-title" className="type-section">
        {t("items")}
      </h2>
      {items.length === 0 ? (
        <Notice>{t("noItems")}</Notice>
      ) : (
        <Input type="search" aria-label={t("filter")} placeholder={t("filter")} value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      {items.length > 0 && shown.length === 0 && <p className="text-sm text-text-2">{t("noMatch")}</p>}
      {groups.map(
        ([key, rows]) =>
          rows.length > 0 && (
            <div key={key} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-text-2">{t(key, { count: rows.length })}</h3>
              {key === "needsCheck" && <p className="text-sm text-text-2">{t("needsCheckHint")}</p>}
              <ul className="divide-y divide-border rounded-2xl bg-surface">
                {rows.map((i) => (
                  <ItemRow key={i.stockRecordId} item={i} name={name(i)} onReport={() => setReporting(i)} />
                ))}
              </ul>
            </div>
          ),
      )}
      {reporting && <ReportSheet stockRecordId={reporting.stockRecordId} about={`${name(reporting)}, ${pharmacyName}`} onClose={() => setReporting(null)} />}
    </section>
  );
}

function ItemRow({ item: i, name, onReport }: { item: Item; name: string; onReport: () => void }) {
  const to = useTranslations("orders");
  const tr = useTranslations("reports");
  const ts = useTranslations("stock");
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 md:px-5">
      <div className="min-w-0 flex-1 basis-56">
        <Link href={`/app/medicine/${encodeURIComponent(i.productId)}`} className="font-semibold text-primary underline-offset-2 hover:underline">
          <bdi>{name}</bdi>
        </Link>
        <ConfirmedAgo at={i.confirmedAt} className="mt-0.5" />
      </div>
      <div className="flex items-center gap-3 max-sm:w-full">
        <StatusChip tone={STATUS_TONE[i.status]}>{ts(`status_${i.status}`)}</StatusChip>
        {i.status !== "OUT" && (
          <ButtonLink size="md" href={`/app/checkout?medicine=${encodeURIComponent(i.productId)}&record=${encodeURIComponent(i.stockRecordId)}`}>
            {to("reserve")}
          </ButtonLink>
        )}
        <Button size="md" variant="ghost" className="max-sm:ms-auto max-sm:!px-3" aria-label={tr("reportFor", { name })} onClick={onReport}>
          <Icon name="flag" size={18} />
          <span className="max-sm:sr-only">{tr("report")}</span>
        </Button>
      </div>
    </li>
  );
}
