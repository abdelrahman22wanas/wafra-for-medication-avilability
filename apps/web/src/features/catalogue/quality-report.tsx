"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { ButtonLink, Card } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { api } from "@/lib/api";
import { type Gap, GAPS } from "./use-catalogue";

type Quality = Record<Gap, number> & { total: number; complete: number };

/** How complete the catalogue is. Each row opens the medicines that miss that fact. */
export function QualityReport() {
  const t = useTranslations("quality");
  const tc = useTranslations("catalogue");
  const format = useFormatter();
  const query = useQuery({ queryKey: ["admin", "quality"], queryFn: () => api<Quality>("/admin/catalogue/quality") });
  const d = query.data;
  const share = (n: number) => (d?.total ? n / d.total : 0);
  const percent = (n: number) => format.number(share(n), { style: "percent", maximumFractionDigits: 1 });
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <LoadState query={query} />
      {d && (
        <>
          <Card className="p-5">
            <p className="text-lg font-semibold">{t("complete", { count: d.complete, total: d.total, percent: percent(d.complete) })}</p>
            <Bar share={share(d.complete)} />
            <p className="mt-3 text-sm text-text-2">{t("completeHint")}</p>
          </Card>
          <section aria-labelledby="gaps" className="flex flex-col gap-3">
            <h2 id="gaps" className="text-xl font-semibold">
              {t("gaps")}
            </h2>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {GAPS.map((g) => (
                <li key={g}>
                  <Link href={`/admin/catalogue?missing=${g}`} className="block px-5 py-4 hover:bg-primary-tint">
                    <span className="flex justify-between gap-4">
                      <span className="font-semibold text-primary">{tc(`missing_${g}`)}</span>
                      <span className="tabular-nums">
                        {format.number(d[g])} <span className="text-text-2">({percent(d[g])})</span>
                      </span>
                    </span>
                    <Bar share={share(d[g])} />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-sm text-text-2">{t("prescriptionHint")}</p>
          </section>
        </>
      )}
      <ButtonLink href="/admin/catalogue" variant="secondary" size="md" className="self-start">
        {t("back")}
      </ButtonLink>
    </div>
  );
}

function Bar({ share }: { share: number }) {
  return (
    <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-sunken">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
    </span>
  );
}
