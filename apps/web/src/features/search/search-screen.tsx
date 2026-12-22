"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Card, Icon, Notice, Spinner, TopBar } from "@/components/ui";
import { useErrorText } from "@/lib/use-error-text";
import { ToTop } from "@/components/ui/to-top";
import { MedicineCard } from "./medicine-card";
import { SearchBar } from "./search-bar";
import { useDebounced, useSearch, useSuggest } from "./use-search";

export function SearchScreen({ submitted }: { submitted: string }) {
  const t = useTranslations("search");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const errorText = useErrorText();
  const [text, setText] = useState(submitted);
  const [inStock, setInStock] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const suggest = useSuggest(useDebounced(text), locale);
  const results = useSearch(submitted, inStock, openNow);
  const showSuggest = text.trim().length >= 2 && text.trim() !== submitted && !!suggest.data?.length;
  const filters = [
    ["inStock", inStock, setInStock],
    ["openNow", openNow, setOpenNow],
  ] as const;

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={t("title")} back="/app" backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        <SearchBar
          value={text}
          onChange={setText}
          onSubmit={() => {
            if (text.trim()) router.replace(`/app/search?q=${encodeURIComponent(text.trim())}`);
          }}
        />

        {showSuggest && (
          <ul aria-label={t("suggestions")} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface md:max-w-3xl">
            {suggest.data!.map((m) => (
              <li key={m.id}>
                <Link href={`/app/medicine/${m.id}`} className="flex min-h-11 flex-col justify-center px-4 py-2 hover:bg-primary-tint">
                  <span>{locale === "ar" ? m.nameAr : m.nameEn}</span>
                  <span className="text-xs text-muted">
                    <bdi>{m.strength}</bdi>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-4 lg:gap-6">
          <div className="flex gap-2" role="group" aria-label={t("filters")}>
            {filters.map(([key, on, set]) => (
              <button
                key={key}
                aria-pressed={on}
                onClick={() => set(!on)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${on ? "border-primary bg-primary-tint text-primary" : "border-field bg-surface text-text"}`}
              >
                {on && <Icon name="check" size={16} />}
                {t(key)}
              </button>
            ))}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {!submitted ? (
              <p className="text-sm text-text-2">{t("typeToSearch")}</p>
            ) : results.isLoading ? (
              <p className="flex items-center gap-2 text-text-2">
                <Spinner />
                {tc("loading")}
              </p>
            ) : results.isError ? (
              <Notice type="error">
                {errorText(results.error)}{" "}
                <button className="underline" onClick={() => results.refetch()}>
                  {tc("retry")}
                </button>
              </Notice>
            ) : results.data?.count === 0 ? (
              <Card>
                <h2 className="font-semibold">{t(openNow ? "noneOpen" : inStock ? "noneInStock" : "noResultsTitle")}</h2>
                <ul className="mt-2 list-disc ps-5 text-sm text-text-2">
                  {(inStock || openNow) && <li>{t("tipFilters")}</li>}
                  <li>{t("tipSpelling")}</li>
                  <li>{t("tipIngredient")}</li>
                  <li>{t("tipBarcode")}</li>
                </ul>
              </Card>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
              {results.data?.results.map((m) => (
                <MedicineCard key={m.id} m={m}>
                  {m.availability.inStockCount > 0 && (
                    <p className="mt-1 text-sm font-semibold text-in">{t("inStockAt", { count: m.availability.inStockCount })}</p>
                  )}
                </MedicineCard>
              ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <ToTop />
    </main>
  );
}
