"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ButtonLink, Card, Icon, Notice, TopBar } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { api } from "@/lib/api";
import { directionsUrl } from "@/lib/map-links";
import { isActive } from "./order-card";
import { PatientOrderCard, type PatientOrder } from "./orders-screen";

/** One reservation with its code, for the counter. */
export function ReceiptScreen({ id, isNew }: { id: string; isNew: boolean }) {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const tp = useTranslations("pharmacy");
  const query = useQuery({ queryKey: ["orders", id], queryFn: () => api<PatientOrder>(`/orders/${encodeURIComponent(id)}`), refetchInterval: 30_000 });
  const o = query.data;
  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("receipt")} back="/app/orders" backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:px-0 lg:max-w-2xl">
        <LoadState query={query} />
        {o && (
          <>
            {isNew && isActive(o) && (
              <Notice>
                <strong>{t("doneTitle")}.</strong> {t("done")}
              </Notice>
            )}
            <PatientOrderCard order={o} />
            {isActive(o) && (
              <Card className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <Link href={`/app/pharmacy/${o.pharmacy.id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-2 hover:underline">
                  <Icon name="store" size={18} />
                  {t("aboutPharmacy")}
                </Link>
                <a href={directionsUrl(o.pharmacy)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-2 hover:underline">
                  <Icon name="map-pin" size={18} />
                  {tp("directions")}
                </a>
              </Card>
            )}
            <ButtonLink href="/app/orders" variant="secondary">
              {t("see")}
            </ButtonLink>
          </>
        )}
      </div>
    </main>
  );
}
