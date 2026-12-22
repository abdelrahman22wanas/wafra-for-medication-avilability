"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Card, Notice, StatusChip, TopBar } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { LazyPharmaciesMap } from "@/features/pharmacy-details/lazy-map";
import { api } from "@/lib/api";
import { ListedPharmacies } from "./listed-pharmacies";

type WafraPharmacy = {
  id: string;
  name: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  isOpenNow: boolean;
  inStock: number;
};

/** Every pharmacy a patient can look up: the ones on Wafra with their stock, then the official list. */
export function PharmaciesScreen() {
  const t = useTranslations("pharmacies");
  const tp = useTranslations("pharmacy");
  const ts = useTranslations("saved");
  const query = useQuery({ queryKey: ["wafra-pharmacies"], queryFn: () => api<WafraPharmacy[]>("/directory/wafra") });
  const { data } = query;
  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-10 px-4 md:px-0">
        <section aria-labelledby="on-wafra" className="flex flex-col gap-4">
          <div>
            <h2 id="on-wafra" className="font-semibold md:text-xl">
              {t("onWafra")}
            </h2>
            <p className="text-sm text-text-2">{t("onWafraHint")}</p>
          </div>
          <LoadState query={query} />
          {!!data?.length && (
            <div className="grid gap-6 lg:grid-cols-2">
              <LazyPharmaciesMap places={data.map((p) => ({ ...p, detail: p.address }))} />
              <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto rounded-[var(--radius-card)] border border-border bg-surface">
                {data.map((p) => (
                  <li key={p.id}>
                    <Link href={`/app/pharmacy/${p.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-primary-tint">
                      <div className="min-w-0">
                        <h3 className="font-semibold">
                          <bdi>{p.name}</bdi>
                        </h3>
                        <p className="text-sm text-text-2">
                          <bdi>{p.district}</bdi>
                        </p>
                        <p className="mt-1 text-xs text-text-2">{ts("medicinesInStock", { count: p.inStock })}</p>
                      </div>
                      <StatusChip tone={p.isOpenNow ? "in" : "unc"}>{tp(p.isOpenNow ? "open" : "closed")}</StatusChip>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {data?.length === 0 && (
            <Card>
              <p className="py-5 text-center text-sm text-text-2">{t("noneOnWafra")}</p>
            </Card>
          )}
        </section>
        <section aria-labelledby="listed" className="flex flex-col gap-4">
          <h2 id="listed" className="font-semibold md:text-xl">
            {t("listed")}
          </h2>
          <Notice>{t("listedHint")}</Notice>
          <ListedPharmacies />
        </section>
      </div>
    </main>
  );
}
