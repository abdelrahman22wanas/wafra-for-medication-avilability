"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ButtonLink, Card, Input, Notice, StatusChip } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { Pager } from "@/features/directory/listed-pharmacies";
import { useDebounced } from "@/features/search/use-search";
import { api } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";
import { CatalogueImport } from "./catalogue-import";
import { type AdminMedicine, type Gap, GAPS, useCatalogue } from "./use-catalogue";

/** UC16: find medicines, set the prescription rule and import a file. */
export function CatalogueBoard() {
  const t = useTranslations("catalogue");
  const tm = useTranslations("medicine");
  const ar = useLocale() === "ar";
  const start = useSearchParams().get("missing");
  const [q, setQ] = useState("");
  const [missing, setMissing] = useState<Gap | "">(GAPS.find((g) => g === start) ?? "");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useCatalogue({ q: useDebounced(q).trim(), missing, page });
  const { data } = query;
  const selected = data?.medicines.find((m) => m.id === selectedId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <CatalogueImport />
        <ButtonLink href="/admin/catalogue/quality" variant="secondary" size="md">
          {t("qualityLink")}
        </ButtonLink>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <Input
          type="search"
          maxLength={80}
          aria-label={t("search")}
          placeholder={t("search")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label={t("filter")}
          value={missing}
          onChange={(e) => {
            setMissing(e.target.value as Gap | "");
            setPage(1);
          }}
          className="h-12 rounded-xl border border-field bg-surface px-4 text-base"
        >
          <option value="">{t("allMedicines")}</option>
          {GAPS.map((g) => (
            <option key={g} value={g}>
              {t(`missing_${g}`)}
            </option>
          ))}
        </select>
      </div>
      <LoadState query={query} />
      {data && (
        <div className="flex items-start gap-5 max-xl:flex-col">
          <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
            <p role="status" className="text-sm text-text-2">
              {t("found", { count: data.total })}
            </p>
            <div className="overflow-x-auto rounded-2xl bg-surface">
              <table className="w-full text-sm">
                <thead className="bg-sunken text-text-2">
                  <tr>
                    {[tm("title"), tm("strength"), tm("form"), tm("prescription")].map((h) => (
                      <th key={h} className="px-5 py-3 text-start font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.medicines.map((m) => (
                    <tr key={m.id} onClick={() => setSelectedId(m.id)} aria-selected={m.id === selectedId} className={`cursor-pointer border-t border-border ${m.id === selectedId ? "bg-primary-tint" : "hover:bg-sunken/60"}`}>
                      <td className="min-w-52 px-5 py-3">
                        <button type="button" className="text-start font-semibold">
                          <bdi>{ar ? m.nameAr : m.nameEn}</bdi>
                        </button>
                        <p className="text-xs text-text-2">
                          <bdi>{m.activeIngredients.join(", ")}</bdi>
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">{m.strength ? <bdi dir="ltr">{m.strength}</bdi> : <Missing />}</td>
                      <td className="px-5 py-3">{m.form ? tm(`forms.${m.form}`) : <Missing />}</td>
                      <td className="px-5 py-3 text-text-2">{t(`rx_${m.prescriptionRequired}`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.total === 0 && <p className="px-5 py-4 text-sm text-text-2">{t("none")}</p>}
            </div>
            {data.pages > 1 && <Pager page={page} pages={data.pages} onChange={setPage} />}
          </div>
          <Card className="w-full shrink-0 p-5 xl:sticky xl:top-8 xl:w-[360px]">
            {selected ? <Details key={selected.id} m={selected} /> : <p className="text-sm text-text-2">{t("pick")}</p>}
          </Card>
        </div>
      )}
    </div>
  );
}

function Missing() {
  return <StatusChip tone="low">{useTranslations("catalogue")("missing")}</StatusChip>;
}

type Change = { id: string; action: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null; createdAt: string; admin: { name: string } };
const ACTIONS = ["IMPORTED", "IMPORT_UPDATED", "PRESCRIPTION", "EQUIVALENCE_CONFIRMED", "EQUIVALENCE_EXCLUDED"] as const;

function Details({ m }: { m: AdminMedicine }) {
  const t = useTranslations("catalogue");
  const tm = useTranslations("medicine");
  const format = useFormatter();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const changes = useQuery({ queryKey: ["admin", "catalogue-changes", m.id], queryFn: () => api<Change[]>(`/admin/catalogue/${encodeURIComponent(m.id)}/changes`) });
  const save = useMutation({
    mutationFn: (requiresPrescription: boolean | null) => api(`/admin/catalogue/${encodeURIComponent(m.id)}/prescription`, { method: "PUT", body: { requiresPrescription } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="type-section">
          <bdi>{m.nameEn}</bdi>
        </h2>
        <p className="text-text-2">
          <bdi>{m.nameAr}</bdi>
        </p>
      </div>
      <dl className="flex flex-col gap-2 text-sm">
        {(
          [
            [tm("ingredients"), m.activeIngredients.join(", ")],
            [tm("packSize"), m.packSize],
            [tm("manufacturer"), m.manufacturer],
            [tm("barcode"), m.barcode],
            [tm("referencePrice"), m.price !== null && format.number(m.price, { style: "currency", currency: "EGP" })],
          ] as const
        ).map(
          ([label, value]) =>
            value && (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-text-2">{label}</dt>
                <dd className="text-end font-semibold">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ),
        )}
      </dl>
      <fieldset disabled={save.isPending}>
        <legend className="mb-1 text-sm font-semibold text-text-2">{t("needsPrescription")}</legend>
        {([true, false, null] as const).map((v) => (
          <label key={String(v)} className="flex min-h-11 items-center gap-3 text-sm">
            <input type="radio" name={`rx-${m.id}`} checked={m.prescriptionRequired === v} onChange={() => save.mutate(v)} className="size-5 accent-primary" />
            {t(`rx_${v}`)}
          </label>
        ))}
        <p className="text-xs text-text-2">{t("rxHint")}</p>
      </fieldset>
      {save.isError && <Notice type="error">{errorText(save.error)}</Notice>}
      <Link href={`/admin/equivalences?medicine=${encodeURIComponent(m.id)}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-2 hover:underline">
        {t("seeEquivalences")}
      </Link>
      <section>
        <h3 className="mb-2 text-sm font-semibold text-text-2">{t("history")}</h3>
        <LoadState query={changes} />
        {changes.data?.length === 0 && <p className="text-sm text-text-2">{t("noHistory")}</p>}
        <ul className="flex flex-col gap-2 text-sm">
          {changes.data?.slice(0, 8).map((c) => (
            <li key={c.id}>
              <p>{t(`change_${ACTIONS.find((a) => a === c.action) ?? "IMPORT_UPDATED"}`)}</p>
              <p className="text-xs text-text-2">
                {t("by", { name: c.admin.name, date: format.dateTime(new Date(c.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" }) })}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
