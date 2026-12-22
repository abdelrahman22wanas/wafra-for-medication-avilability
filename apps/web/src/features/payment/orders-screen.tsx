"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, ButtonLink, Card, Icon, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { isActive, type Order, OrderCard, useOrderErrorText } from "./order-card";
import { OrderLists } from "./order-lists";

export type PatientOrder = Order & { pharmacy: { id: string; name: string; district: string; address: string; phone: string; latitude: number; longitude: number } };

/** The patient's reservations. */
export function OrdersScreen() {
  const t = useTranslations("orders");
  const query = useQuery({ queryKey: ["orders"], queryFn: () => api<PatientOrder[]>("/orders"), refetchInterval: 30_000 });
  return (
    <OrderLists
      query={query}
      empty={
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="max-w-sm text-sm text-text-2">{t("emptyPatient")}</p>
          <ButtonLink href="/app">{t("find")}</ButtonLink>
        </Card>
      }
    >
      {(o) => (
        <PatientOrderCard key={o.id} order={o}>
          <ButtonLink href={`/app/orders/${o.id}`} size="md" variant="ghost">
            {t("details")}
          </ButtonLink>
        </PatientOrderCard>
      )}
    </OrderLists>
  );
}

export function PatientOrderCard({ order: o, children }: { order: PatientOrder; children?: React.ReactNode }) {
  const t = useTranslations("orders");
  const errorText = useOrderErrorText();
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const cancel = useMutation({
    mutationFn: () => api(`/orders/${o.id}/cancel`, { method: "POST" }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
  return (
    <OrderCard order={o}>
      <div className="text-sm">
        <p className="font-semibold">
          <bdi>{o.pharmacy.name}</bdi>
        </p>
        <p className="text-text-2">
          <bdi>{o.pharmacy.address}</bdi>
        </p>
      </div>
      {cancel.isError && <Notice type="error">{errorText(cancel.error)}</Notice>}
      {isActive(o) && (
        <>
          <p className="text-sm text-text-2">{t(o.status === "READY" ? "readyHint" : "reservedHint")}</p>
          {asking ? (
            <div className="grid grid-cols-2 gap-2">
              <Button size="md" variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                {t("cancelYes")}
              </Button>
              <Button size="md" variant="secondary" disabled={cancel.isPending} onClick={() => setAsking(false)}>
                {t("keep")}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${o.pharmacy.phone}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold text-primary hover:bg-primary-tint">
                <Icon name="phone" size={18} />
                {t("call")}
              </a>
              <Button size="md" variant="ghost" onClick={() => setAsking(true)}>
                {t("cancel")}
              </Button>
            </div>
          )}
        </>
      )}
      {children}
    </OrderCard>
  );
}
