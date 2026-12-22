"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Notice, Spinner, TopBar } from "@/components/ui";
import { isActive, type Order, useOrderErrorText } from "./order-card";

/** Open reservations first, then the finished ones. Used by the patient's and the pharmacist's page. */
export function OrderLists<T extends Order>({ query, empty, children }: { query: UseQueryResult<T[]>; empty: React.ReactNode; children: (order: T) => React.ReactNode }) {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const errorText = useOrderErrorText();
  const { data, error, isLoading, refetch } = query;
  const groups = [
    ["open", data?.filter(isActive) ?? []],
    ["past", data?.filter((o) => !isActive(o)) ?? []],
  ] as const;

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} />
      <div className="flex flex-col gap-6 px-4 md:px-0">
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
        {data?.length === 0 && empty}
        {groups.map(
          ([key, orders]) =>
            orders.length > 0 && (
              <section key={key} aria-labelledby={`orders-${key}`} className="flex flex-col gap-3">
                <h2 id={`orders-${key}`} className="font-semibold md:text-xl">
                  {t(key)}
                </h2>
                <div className="grid gap-4 md:grid-cols-2 md:items-start">{orders.map(children)}</div>
              </section>
            ),
        )}
      </div>
    </main>
  );
}
