"use client";

import { useQuery } from "@tanstack/react-query";
import type { SearchResultItem } from "@wafra/shared";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { MedicineCard } from "@/features/search/medicine-card";
import { api } from "@/lib/api";

const SHOWN = 6;

/** Other medicines with the same ingredients, strength and form (10.3 to 10.5). It only suggests; the pharmacist decides. */
export function Alternatives({ productId }: { productId: string }) {
  const t = useTranslations("alternatives");
  const ts = useTranslations("search");
  const [all, setAll] = useState(false);
  const { data } = useQuery({
    queryKey: ["alternatives", productId],
    queryFn: () => api<{ total: number; alternatives: SearchResultItem[] }>(`/medicines/${encodeURIComponent(productId)}/alternatives`),
  });
  if (!data?.total) return null; // most medicines have none, and the page is complete without it
  return (
    <section aria-labelledby="alternatives-title" className="flex flex-col gap-3">
      <h2 id="alternatives-title" className="font-semibold md:text-xl">
        {t("title")}
      </h2>
      <Notice type="medical">{t("notice")}</Notice>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {data.alternatives.slice(0, all ? undefined : SHOWN).map((m) => (
          <MedicineCard key={m.id} m={m}>
            <p className={`mt-1 text-sm ${m.availability.inStockCount ? "font-semibold text-in" : "text-text-2"}`}>
              {m.availability.inStockCount ? ts("inStockAt", { count: m.availability.inStockCount }) : ts("noneInStock")}
            </p>
          </MedicineCard>
        ))}
      </div>
      {!all && data.alternatives.length > SHOWN && (
        <Button variant="secondary" size="md" className="self-start" onClick={() => setAll(true)}>
          {t("showAll", { count: data.alternatives.length })}
        </Button>
      )}
    </section>
  );
}
