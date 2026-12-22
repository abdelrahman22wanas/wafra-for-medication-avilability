"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Card, type ChipTone, StatusChip } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

export type OrderStatus = "RESERVED" | "READY" | "COLLECTED" | "CANCELLED";
export type Order = {
  id: string;
  code: string;
  status: OrderStatus;
  cancelledBy: "PATIENT" | "PHARMACIST" | null;
  createdAt: string;
  items: { productId: string; quantity: number; product: { tradeName: string; tradeNameAr: string | null } | null }[];
};

const TONE: Record<OrderStatus, ChipTone> = { RESERVED: "low", READY: "in", COLLECTED: "unc", CANCELLED: "out" };
const CODES = ["NOT_IN_STOCK", "ALREADY_RESERVED", "TOO_MANY_ORDERS", "ORDER_CHANGED"] as const;

export const isActive = (o: { status: OrderStatus }) => o.status === "RESERVED" || o.status === "READY";

/** The API's reservation errors in the reader's language. */
export function useOrderErrorText() {
  const t = useTranslations("orders");
  const errorText = useErrorText();
  return (error: unknown) => {
    const code = error instanceof ApiError && CODES.find((c) => c === error.code);
    return code ? t(`error_${code}`) : errorText(error);
  };
}

/** The code the patient shows and the pharmacist looks for. */
export function PickupCode({ code }: { code: string }) {
  const t = useTranslations("orders");
  return (
    <p className="flex items-baseline justify-between gap-3 rounded-xl bg-primary-tint px-4 py-3 text-primary-strong">
      <span className="text-sm font-medium">{t("code")}</span>
      <bdi dir="ltr" className="text-xl font-bold tabular-nums tracking-wider">
        {code}
      </bdi>
    </p>
  );
}

/** One reservation. `children` holds what differs: the pharmacy for a patient, the buttons for each side. */
export function OrderCard({ order: o, children }: { order: Order; children?: React.ReactNode }) {
  const t = useTranslations("orders");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <ul className="min-w-0">
          {o.items.map((i) => (
            <li key={i.productId}>
              <h3 className="font-semibold">
                <bdi>{(ar && i.product?.tradeNameAr) || i.product?.tradeName || i.productId}</bdi>
              </h3>
              <p className="text-sm text-text-2">{t("packs", { count: i.quantity })}</p>
            </li>
          ))}
        </ul>
        <span className="shrink-0">
          <StatusChip tone={TONE[o.status]}>{t(o.cancelledBy ? `cancelledBy_${o.cancelledBy}` : `status_${o.status}`)}</StatusChip>
        </span>
      </div>
      <p className="text-xs text-text-2">
        {t("reservedAt", { time: format.dateTime(new Date(o.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }) })}
      </p>
      {isActive(o) && <PickupCode code={o.code} />}
      {children}
    </Card>
  );
}
