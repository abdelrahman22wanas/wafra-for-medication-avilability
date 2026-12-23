"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Icon, Notice } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { api, ApiError } from "@/lib/api";
import { useErrorText } from "@/lib/use-error-text";

type Problem = "NO_NAME" | "REPEATED" | "NAME_NOT_UNIQUE" | "BAD_BARCODE" | "BARCODE_TAKEN" | "INCOMPLETE";
const ERRORS = ["NOT_UTF8", "BAD_CSV", "TOO_MANY_ROWS", "FILE_REQUIRED"] as const;
type Counts = { id: string; totalRows: number; created: number; updated: number; unchanged: number; skipped: number; flagged: number };
type Result = Counts & { problems: { rowNumber: number; name: string; problem: Problem }[] };
type Run = Counts & { fileName: string; createdAt: string; admin: { name: string } };

const EXAMPLE =
  "\uFEFFname,trade_name_ar,active_ingredients,manufacturer,price,barcode,requires_prescription\nExample 500 mg 20 Tablets,مثال 500 مجم 20 قرص,paracetamol,Example Pharma,25.50,,no\n";

/** Upload a CSV file, then see what was saved and which rows were not. */
export function CatalogueImport() {
  const t = useTranslations("catalogueImport");
  const format = useFormatter();
  const errorText = useErrorText();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const runs = useQuery({ queryKey: ["admin", "imports"], queryFn: () => api<Run[]>("/admin/catalogue/imports"), enabled: open });
  const upload = useMutation({
    mutationFn: (f: File) => {
      const form = new FormData();
      form.append("file", f);
      return api<Result>("/admin/catalogue/import", { form });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const known = upload.error instanceof ApiError ? ERRORS.find((c) => c === (upload.error as ApiError).code) : undefined;
  const r = upload.data;

  if (!open) {
    return (
      <Button size="md" onClick={() => setOpen(true)}>
        <Icon name="upload" size={18} />
        {t("open")}
      </Button>
    );
  }
  return (
    <Card className="flex w-full flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="type-section">{t("title")}</h2>
        <button aria-label={t("close")} onClick={() => setOpen(false)} className="-m-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="x" size={20} />
        </button>
      </div>
      <p className="max-w-3xl text-sm text-text-2">{t("hint")}</p>
      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (file) upload.mutate(file);
        }}
      >
        <input
          type="file"
          accept=".csv,text/csv"
          aria-label={t("file")}
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            upload.reset();
          }}
          className="min-w-0 max-w-full text-sm file:me-3 file:h-11 file:cursor-pointer file:rounded-xl file:border file:border-solid file:border-border file:bg-surface file:px-4 file:font-semibold file:text-primary"
        />
        <Button size="md" type="submit" disabled={!file} loading={upload.isPending}>
          {t("upload")}
        </Button>
        <a
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(EXAMPLE)}`}
          download="wafra-medicines-example.csv"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-2 hover:underline"
        >
          <Icon name="download" size={18} />
          {t("example")}
        </a>
      </form>
      {upload.isError && <Notice type="error">{known ? t(`error_${known}`) : errorText(upload.error)}</Notice>}
      {r && (
        <div className="flex flex-col gap-3">
          <Notice>{t("result", { created: r.created, updated: r.updated, unchanged: r.unchanged, skipped: r.skipped })}</Notice>
          {r.problems.length > 0 && (
            <div className="max-h-72 overflow-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-sunken text-text-2">
                  <tr>
                    {[t("row"), t("name"), t("problem")].map((h) => (
                      <th key={h} className="px-4 py-2 text-start font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.problems.map((p) => (
                    <tr key={`${p.rowNumber}-${p.problem}`} className="border-t border-border">
                      <td className="px-4 py-2 tabular-nums">{p.rowNumber}</td>
                      <td className="px-4 py-2">
                        <bdi>{p.name}</bdi>
                      </td>
                      <td className="px-4 py-2">{t(`problem_${p.problem}`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-text-2">{t("recent")}</h3>
        <LoadState query={runs} />
        {runs.data?.length === 0 && <p className="text-sm text-text-2">{t("noRecent")}</p>}
        <ul className="divide-y divide-border text-sm">
          {runs.data?.map((run) => (
            <li key={run.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2">
              <span className="font-semibold">
                <bdi>{run.fileName}</bdi>
              </span>
              <span className="text-text-2">{t("runCounts", { created: run.created, updated: run.updated, skipped: run.skipped })}</span>
              <span className="text-text-2">
                {run.admin.name}, {format.dateTime(new Date(run.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
