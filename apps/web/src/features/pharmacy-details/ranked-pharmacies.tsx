"use client";

import { useQuery } from "@tanstack/react-query";
import type { MedicineDetails } from "@wafra/shared";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button, Card, Icon, Notice, TopBar } from "@/components/ui";
import { LoadState } from "@/components/ui/load-state";
import { PharmacyRows, StockCount, type StockRecord, useStockRecords } from "@/features/reports/medicine-pharmacies";
import { api } from "@/lib/api";
import { distanceKm, type Position } from "@/lib/map-links";
import { LazyPharmaciesMap } from "./lazy-map";

/** The same groups as the API: fresh stock, then unconfirmed stock, then out of stock. Distance only sorts inside a group. */
const group = (r: StockRecord) => (r.status === "OUT" ? 2 : r.freshness === "UNCONFIRMED" ? 1 : 0);

/** Every pharmacy with one medicine (UC7), as a list or on a map. The API ranks them; "Nearest first" sorts in the browser. */
export function RankedPharmacies({ medicineId }: { medicineId: string }) {
  const t = useTranslations("ranked");
  const tc = useTranslations("common");
  const tr = useTranslations("reports");
  const ts = useTranslations("stock");
  const format = useFormatter();
  const ar = useLocale() === "ar";
  const [map, setMap] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [here, setHere] = useState<Position | null>(null);
  const [location, setLocation] = useState<"idle" | "asking" | "failed">("idle");
  const medicine = useQuery({ queryKey: ["medicine", medicineId], queryFn: () => api<MedicineDetails>(`/medicines/${encodeURIComponent(medicineId)}`) });
  const query = useStockRecords(medicineId);

  const locate = () => {
    if (here) return setHere(null);
    if (!navigator.geolocation) return setLocation("failed");
    setLocation("asking");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setHere({ latitude: coords.latitude, longitude: coords.longitude });
        setLocation("idle");
      },
      () => setLocation("failed"),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const rows = (query.data ?? []).filter((r) => !openOnly || r.isOpenNow).map((r) => ({ ...r, km: here ? distanceKm(here, r) : null }));
  if (here) rows.sort((a, b) => group(a) - group(b) || a.km! - b.km!);
  const m = medicine.data;
  const filter = (on: boolean) =>
    `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${on ? "border-primary bg-primary-tint text-primary" : "border-border bg-surface text-text-2"}`;

  return (
    <main className="flex flex-col gap-4 pb-4">
      <TopBar title={tr("pharmacies")} back={`/app/medicine/${encodeURIComponent(medicineId)}`} backLabel={tc("back")} />
      <div className="flex flex-col gap-4 px-4 md:px-0">
        <LoadState query={medicine} />
        {m && (
          <p className="text-text-2">
            <bdi>{ar ? m.nameAr : m.nameEn}</bdi>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)} className={filter(openOnly)}>
            {openOnly && <Icon name="check" size={16} />}
            {t("openNow")}
          </button>
          <button aria-pressed={!!here} disabled={location === "asking"} onClick={locate} className={filter(!!here)}>
            <Icon name={here ? "check" : "map-pin"} size={16} />
            {t(location === "asking" ? "locating" : "nearest")}
          </button>
          <Button size="md" variant="secondary" className="ms-auto" onClick={() => setMap(!map)}>
            {t(map ? "showList" : "showMap")}
          </Button>
        </div>
        {location === "failed" && <Notice type="error">{t("noLocation")}</Notice>}
        {here && <p className="text-xs text-text-2">{t("locationPrivate")}</p>}
        <LoadState query={query} />
        {query.data && rows.length === 0 && (
          <Card>
            <p className="py-5 text-center text-sm text-text-2">{query.data.length ? t("noneOpen") : tr("noPharmacies")}</p>
          </Card>
        )}
        {rows.length > 0 && <StockCount records={rows} />}
        {rows.length > 0 &&
          (map ? (
            <LazyPharmaciesMap key={String(openOnly)} places={rows.map((r) => ({ id: r.pharmacyId, name: r.pharmacyName, detail: ts(`status_${r.status}`), latitude: r.latitude, longitude: r.longitude }))} />
          ) : (
            <PharmacyRows rows={rows} medicineId={medicineId} distance={(r) => (r.km === null ? null : t("away", { km: format.number(r.km, { maximumFractionDigits: 1 }) }))} />
          ))}
        <p className="text-xs text-text-2">{t("order")}</p>
      </div>
    </main>
  );
}
