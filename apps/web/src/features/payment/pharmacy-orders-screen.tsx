"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { isActive, type Order, OrderCard, useOrderErrorText } from "./order-card";
import { OrderLists } from "./order-lists";

/** Reservations at the pharmacist's own pharmacy: prepare them, hand them over, or cancel them. */
export function PharmacyOrdersScreen() {
  const t = useTranslations("orders");
  const query = useQuery({ queryKey: ["pharmacy-orders"], queryFn: () => api<Order[]>("/pharmacy/orders"), refetchInterval: 30_000 });
  return (
    <OrderLists
      query={query}
      empty={
        <Card>
          <p className="py-5 text-center text-sm text-text-2">{t("emptyPharmacy")}</p>
        </Card>
      }
    >
      {(o) => <PharmacyOrderCard key={o.id} order={o} />}
    </OrderLists>
  );
}

function PharmacyOrderCard({ order: o }: { order: Order }) {
  const t = useTranslations("orders");
  const errorText = useOrderErrorText();
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const move = useMutation({
    mutationFn: (status: "READY" | "COLLECTED" | "CANCELLED") => api(`/pharmacy/orders/${o.id}`, { method: "PATCH", body: { status } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["pharmacy-orders"] }),
  });
  const next = o.status === "RESERVED" ? "READY" : "COLLECTED";
  return (
    <OrderCard order={o}>
      {move.isError && <Notice type="error">{errorText(move.error)}</Notice>}
      {isActive(o) && (
        <div className="grid grid-cols-2 gap-2">
          {asking ? (
            <>
              <Button size="md" variant="danger" loading={move.isPending} onClick={() => move.mutate("CANCELLED")}>
                {t("cancelYes")}
              </Button>
              <Button size="md" variant="secondary" disabled={move.isPending} onClick={() => setAsking(false)}>
                {t("keep")}
              </Button>
            </>
          ) : (
            <>
              <Button size="md" loading={move.isPending} onClick={() => move.mutate(next)}>
                {t(`mark_${next}`)}
              </Button>
              <Button size="md" variant="ghost" disabled={move.isPending} onClick={() => setAsking(true)}>
                {t("cancel")}
              </Button>
            </>
          )}
        </div>
      )}
    </OrderCard>
  );
}
