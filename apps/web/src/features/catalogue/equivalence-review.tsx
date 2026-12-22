"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MedicineSummary } from "@wafra/shared";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, type ChipTone, Input, Notice, StatusChip } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { useDebounced } from "@/features/search/use-search";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { useCatalogue } from "./use-catalogue";

type Action = "CONFIRM" | "EXCLUDE";
type Difference = "NOT_COMPLETE" | "STRENGTH" | "FORM" | "RELEASE" | "PLACE";
type Row = { medicine: MedicineSummary; difference: Difference | null; decision: { action: Action; reason: string | null; at: string; by: string } | null };
type Review = { medicine: MedicineSummary; total: number; others: Row[] };
type Name = { id: string; tradeName: string; tradeNameAr: string | null };
type Decision = { id: string; action: Action; reason: string | null; updatedAt: string; admin: { name: string }; product: Name; targetProduct: Name };

/** UC16: what counts as an alternative of a medicine, and the admin's own decisions. */
export function EquivalenceReview() {
  const t = useTranslations("equivalences");
  const ar = useLocale() === "ar";
  const router = useRouter();
  const selected = useSearchParams().get("medicine");
  const [q, setQ] = useState("");
  const text = useDebounced(q).trim();
  const found = useCatalogue({ q: text, page: 1 }, text.length >= 2);
  const choose = (id: string) => {
    setQ("");
    router.replace(`/admin/equivalences?medicine=${encodeURIComponent(id)}`, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="max-w-2xl">
        <Input type="search" maxLength={80} aria-label={t("search")} placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
        {text.length >= 2 && (
          <div className="mt-2">
            <LoadState query={found} />
            {found.data?.total === 0 && <p className="text-sm text-text-2">{t("noneFound")}</p>}
            {!!found.data?.total && (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-surface">
                {found.data.medicines.map((m) => (
                  <li key={m.id}>
                    <button onClick={() => choose(m.id)} className="min-h-11 w-full px-4 py-2 text-start text-sm hover:bg-primary-tint">
                      <bdi>{ar ? m.nameAr : m.nameEn}</bdi>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      {selected && <ReviewOf key={selected} id={selected} />}
      <Recent onChoose={choose} />
    </div>
  );
}

function ReviewOf({ id }: { id: string }) {
  const t = useTranslations("equivalences");
  const tm = useTranslations("medicine");
  const ar = useLocale() === "ar";
  const query = useQuery({ queryKey: ["admin", "equivalences", id], queryFn: () => api<Review>(`/admin/equivalences?productId=${encodeURIComponent(id)}`) });
  const d = query.data;
  return (
    <section aria-labelledby="review-title" className="flex flex-col gap-4">
      <LoadState query={query} />
      {d && (
        <>
          <div>
            <h2 id="review-title" className="text-xl font-bold">
              <bdi>{ar ? d.medicine.nameAr : d.medicine.nameEn}</bdi>
            </h2>
            <p className="text-sm text-text-2">
              {[d.medicine.activeIngredients.join(" + "), d.medicine.strength, d.medicine.form && tm(`forms.${d.medicine.form}`)].filter(Boolean).map((x) => (
                <bdi key={x} className="me-3">
                  {x}
                </bdi>
              ))}
            </p>
          </div>
          {d.total === 0 ? (
            <Notice>{t(d.medicine.activeIngredients.length ? "alone" : "noIngredients")}</Notice>
          ) : (
            <p className="text-sm text-text-2">{t("sameIngredients", { count: d.total, shown: d.others.length })}</p>
          )}
          {d.others.length > 0 && (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {d.others.map((o) => (
                <ReviewRow key={o.medicine.id} productId={id} row={o} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function ReviewRow({ productId, row: { medicine: m, difference, decision } }: { productId: string; row: Row }) {
  const t = useTranslations("equivalences");
  const tc = useTranslations("common");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const [asking, setAsking] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const decide = useMutation({
    mutationFn: (action: Action) => api(`/admin/equivalences/${action === "CONFIRM" ? "confirm" : "exclude"}`, { body: { productId, targetProductId: m.id, reason } }),
    onSuccess: () => {
      setAsking(null);
      setReason("");
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const counts = decision ? decision.action === "CONFIRM" : difference === null;
  const tone: ChipTone = counts ? "in" : decision ? "out" : "unc";
  const name = ar ? m.nameAr : m.nameEn;

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-semibold">
            <bdi>{name}</bdi>
          </p>
          <p className="text-sm text-text-2">
            {decision
              ? t("decidedBy", { name: decision.by, date: format.dateTime(new Date(decision.at), { dateStyle: "medium" }) })
              : t(difference ? `difference_${difference}` : "match")}
          </p>
          {decision?.reason && (
            <p className="text-sm text-text-2">
              <bdi>{decision.reason}</bdi>
            </p>
          )}
        </div>
        <StatusChip tone={tone}>{t(counts ? "alternative" : decision ? "excluded" : "notAlternative")}</StatusChip>
        <Button size="md" variant="secondary" aria-label={t(counts ? "excludeNamed" : "confirmNamed", { name })} onClick={() => setAsking(counts ? "EXCLUDE" : "CONFIRM")}>
          {t(counts ? "exclude" : "confirm")}
        </Button>
      </div>
      {asking && (
        <form
          className="flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            decide.mutate(asking);
          }}
        >
          <Input autoFocus maxLength={300} aria-label={t("reason")} placeholder={t("reason")} value={reason} onChange={(e) => setReason(e.target.value)} className="flex-1 basis-60" />
          <Button size="md" type="submit" variant={asking === "EXCLUDE" ? "danger" : "primary"} loading={decide.isPending}>
            {t(asking === "EXCLUDE" ? "exclude" : "confirm")}
          </Button>
          <Button size="md" type="button" variant="ghost" onClick={() => setAsking(null)}>
            {tc("cancel")}
          </Button>
        </form>
      )}
      {decide.isError && <Notice type="error">{errorText(decide.error)}</Notice>}
    </li>
  );
}

function Recent({ onChoose }: { onChoose: (id: string) => void }) {
  const t = useTranslations("equivalences");
  const ar = useLocale() === "ar";
  const format = useFormatter();
  const query = useQuery({ queryKey: ["admin", "equivalences", "recent"], queryFn: () => api<Decision[]>("/admin/equivalences/recent") });
  const name = (n: Name) => (ar && n.tradeNameAr) || n.tradeName;
  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold">{t("recent")}</h2>
      <LoadState query={query} />
      {query.data?.length === 0 && <p className="mt-1 text-sm text-text-2">{t("noRecent")}</p>}
      <ul className="divide-y divide-border">
        {query.data?.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 text-sm">
            <button onClick={() => onChoose(d.product.id)} className="min-w-0 flex-1 basis-72 text-start text-primary underline-offset-2 hover:underline">
              <bdi>{name(d.product)}</bdi>
              <br />
              <bdi>{name(d.targetProduct)}</bdi>
            </button>
            <StatusChip tone={d.action === "CONFIRM" ? "in" : "out"}>{t(d.action === "CONFIRM" ? "alternative" : "excluded")}</StatusChip>
            <span className="text-text-2">{t("decidedBy", { name: d.admin.name, date: format.dateTime(new Date(d.updatedAt), { dateStyle: "medium" }) })}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
