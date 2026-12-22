"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Icon, Input } from "@/components/ui";
import { ToTop } from "@/components/ui/to-top";
import { LoadState } from "@/components/ui/load-state";
import { useDebounced } from "@/features/search/use-search";
import { api } from "@/lib/api";
import { mapSearchUrl } from "@/lib/map-links";
import { type Area, type AreaFilter, AREAS } from "./areas";

type Listed = {
  total: number;
  pages: number;
  pharmacies: { id: string; name: string; address: string; area: Area | null; licenseNumber: string }[];
  areas: { area: Area | null; count: number }[];
};

/** The official list of licensed pharmacies in Matrouh. Their stock is not known, and the page says so. */
export function ListedPharmacies() {
  const t = useTranslations("pharmacies");
  const [q, setQ] = useState("");
  const [area, setArea] = useState<AreaFilter>("EL_ALAMEIN");
  const [page, setPage] = useState(1);
  const text = useDebounced(q).trim();
  const params = new URLSearchParams({ page: String(page), ...(text && { q: text }), ...(area !== "ALL" && { area }) });
  const query = useQuery({
    queryKey: ["listed-pharmacies", params.toString()],
    queryFn: () => api<Listed>(`/directory/listed?${params}`),
    placeholderData: keepPreviousData,
  });
  const { data } = query;
  const count = (a: AreaFilter) =>
    a === "ALL" ? data?.areas.reduce((n, x) => n + x.count, 0) : data?.areas.find((x) => (x.area ?? "NONE") === a)?.count;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-[1fr_18rem]">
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
          aria-label={t("area")}
          value={area}
          onChange={(e) => {
            setArea(e.target.value as AreaFilter);
            setPage(1);
          }}
          className="h-12 rounded-xl border border-field bg-surface px-4 text-base"
        >
          {(["ALL", ...AREAS, "NONE"] as const).map((a) => (
            <option key={a} value={a}>
              {t(`area_${a}`)}
              {count(a) !== undefined && ` (${count(a)})`}
            </option>
          ))}
        </select>
      </div>
      <LoadState query={query} />
      {data && (
        <>
          <p role="status" className="text-sm text-text-2">
            {t("found", { count: data.total })}
          </p>
          {data.total === 0 && (
            <Card>
              <p className="py-5 text-center text-sm text-text-2">{t("none")}</p>
            </Card>
          )}
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.pharmacies.map((p) => (
              <li key={p.id} className="scroll-reveal">
                <Card className="flex h-full flex-col gap-2">
                  <h3 className="font-semibold">
                    <bdi>{t("named", { name: p.name })}</bdi>
                  </h3>
                  <p className="text-sm text-text-2">
                    <bdi>{p.address}</bdi>
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <p className="text-xs text-text-2">{t("license", { number: p.licenseNumber })}</p>
                    <a
                      href={mapSearchUrl(`صيدلية ${p.name} ${p.address} مطروح`)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t("findOnMapNamed", { name: p.name })}
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-2 hover:underline"
                    >
                      <Icon name="map-pin" size={18} />
                      {t("findOnMap")}
                    </a>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {data.pages > 1 && <Pager page={page} pages={data.pages} onChange={setPage} />}
          <ToTop />
        </>
      )}
    </div>
  );
}

export function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  const t = useTranslations("pharmacies");
  return (
    <nav aria-label={t("pagesLabel")} className="flex items-center justify-center gap-4">
      <Button variant="secondary" size="md" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t("previous")}
      </Button>
      <span className="text-sm text-text-2">{t("page", { page, pages })}</span>
      <Button variant="secondary" size="md" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        {t("next")}
      </Button>
    </nav>
  );
}
