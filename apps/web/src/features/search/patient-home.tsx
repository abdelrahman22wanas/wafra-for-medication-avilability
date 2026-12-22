"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Icon, Notice, Spinner } from "@/components/ui";
import { useErrorText } from "@/lib/use-error-text";
import { MedicineCard } from "./medicine-card";
import { SearchBar } from "./search-bar";
import { useCommon, useRecent } from "./use-search";

/** Patient home (S5): search, recent searches and common medicines. */
export function PatientHome() {
  const t = useTranslations("search");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const router = useRouter();
  const [q, setQ] = useState("");
  const { list: recent, remove } = useRecent();
  const common = useCommon();
  const go = (term: string) => {
    if (term.trim()) router.push(`/app/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <main className="flex flex-col gap-6 p-4 md:gap-10 md:p-0">
      <section className="flex flex-col gap-5 md:gap-7 md:rounded-2xl md:bg-primary-tint md:px-12 md:py-14">
        <h1 className="max-w-3xl type-hero max-md:type-title">{t("homeTitle")}</h1>
        <SearchBar value={q} onChange={setQ} onSubmit={() => go(q)} />
      </section>

      <section aria-labelledby="recent" className="flex flex-col gap-2">
        <div className="flex min-h-11 items-center justify-between">
          <h2 id="recent" className="type-section">
            {t("recent")}
          </h2>
          {!!recent.data?.length && (
            <Button size="md" variant="ghost" loading={remove.isPending} onClick={() => remove.mutate(undefined)}>
              {t("clear")}
            </Button>
          )}
        </div>
        {remove.isError && <Notice type="error">{errorText(remove.error)}</Notice>}
        {recent.isLoading ? (
          <Spinner className="text-muted" />
        ) : recent.isError ? (
          <Notice type="error">{errorText(recent.error)}</Notice>
        ) : recent.data?.length ? (
          <ul className="flex flex-wrap gap-2">
            {recent.data.map((r) => (
              <li key={r.id} className="flex items-center rounded-full bg-primary-tint text-sm">
                <button className="min-h-11 ps-4 pe-1" onClick={() => go(r.query)}>
                  {r.query}
                </button>
                <button
                  className="inline-flex size-11 items-center justify-center text-text-2"
                  aria-label={t("removeNamed", { query: r.query })}
                  onClick={() => remove.mutate(r.id)}
                >
                  <Icon name="x" size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-text-2">{t("noRecent")}</p>
        )}
      </section>

      <section aria-labelledby="common" className="flex flex-col gap-3">
        <h2 id="common" className="type-section">
          {t("common")}
        </h2>
        {common.isLoading ? (
          <Spinner className="text-muted" />
        ) : common.isError ? (
          <Notice type="error">
            {errorText(common.error)}{" "}
            <button className="underline" onClick={() => common.refetch()}>
              {tc("retry")}
            </button>
          </Notice>
        ) : common.data?.length ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {common.data.map((m) => (
              <MedicineCard key={m.id} m={m} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-text-2">{t("noCommon")}</p>
        )}
      </section>
    </main>
  );
}
