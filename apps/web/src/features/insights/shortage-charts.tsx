"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Card } from "@/components/ui";

export type Counts = { out: number; low: number; reports: number };
type Series = keyof Counts;
const FILL: Record<Series, string> = { out: "bg-out", low: "bg-low", reports: "bg-nc" };

function Legend({ series }: { series: Series[] }) {
  const t = useTranslations("insights");
  return (
    <ul className="flex flex-wrap gap-4 text-xs text-text-2">
      {series.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span aria-hidden className={`size-2.5 rounded-sm ${FILL[s]}`} />
          {t(s)}
        </li>
      ))}
    </ul>
  );
}

function CountsTable({ first, rows }: { first: string; rows: (Counts & { id: string; label: string })[] }) {
  const t = useTranslations("insights");
  const format = useFormatter();
  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer content-center font-semibold text-primary">{t("showTable")}</summary>
      <table className="w-full text-start tabular-nums">
        <thead className="text-text-2">
          <tr>
            {[first, t("out"), t("low"), t("reports")].map((h) => (
              <th key={h} scope="col" className="border-b border-border py-2 text-start font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row" className="py-1.5 text-start font-normal">
                <bdi>{r.label}</bdi>
              </th>
              <td>{format.number(r.out)}</td>
              <td>{format.number(r.low)}</td>
              <td>{format.number(r.reports)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** How many records are out or low now, for each district or medicine. */
export function ShortageBars({ title, note, first, rows }: { title: string; note?: string; first: string; rows: (Counts & { id: string; label: string })[] }) {
  const t = useTranslations("insights");
  const format = useFormatter();
  const max = Math.max(1, ...rows.map((r) => r.out + r.low));
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {note && <p className="text-sm text-text-2">{note}</p>}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-text-2">{t("noShortages")}</p>
      ) : (
        <>
          <Legend series={["out", "low"]} />
          <ul className="flex flex-col gap-3">
            {rows.map((r) => (
              <li key={r.id} title={t("tip", { label: r.label, out: r.out, low: r.low, reports: r.reports })} className="group">
                <p className="mb-1 text-sm">
                  <bdi>{r.label}</bdi>
                </p>
                <div className="flex h-4 items-center gap-1.5">
                  <div className="flex h-full gap-0.5 overflow-hidden rounded-e group-hover:brightness-110" style={{ width: `${((r.out + r.low) / max) * 85}%` }}>
                    {(["out", "low"] as const).map((s) => r[s] > 0 && <span key={s} aria-hidden className={FILL[s]} style={{ flexGrow: r[s] }} />)}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{format.number(r.out + r.low)}</span>
                </div>
              </li>
            ))}
          </ul>
          <CountsTable first={first} rows={rows} />
        </>
      )}
    </Card>
  );
}

function Columns({ rows, series }: { rows: (Counts & { label: string })[]; series: Series[] }) {
  const t = useTranslations("insights");
  const format = useFormatter();
  const total = (r: Counts) => series.reduce((n, s) => n + r[s], 0);
  const max = Math.max(1, ...rows.map(total));
  return (
    <div className="flex gap-2">
      <div aria-hidden className="flex h-28 w-6 shrink-0 flex-col justify-between text-end text-xs text-text-2 tabular-nums">
        <span>{format.number(max)}</span>
        <span>{format.number(0)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-28 items-end border-y border-border">
          {rows.map((r) => (
            <div
              key={r.label}
              role="img"
              aria-label={t("tip", r)}
              title={t("tip", r)}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5 px-px hover:bg-sunken"
            >
              {series.map((s) => r[s] > 0 && <span key={s} className={`w-full max-w-6 first:rounded-t ${FILL[s]}`} style={{ height: `${(r[s] / max) * 95}%` }} />)}
            </div>
          ))}
        </div>
        <div aria-hidden className="mt-1 flex justify-between text-xs text-text-2">
          <span>{rows[0]?.label}</span>
          {rows.length > 1 && <span>{rows[rows.length - 1].label}</span>}
        </div>
      </div>
    </div>
  );
}

/** Changes to out or low, and reports, for each day or month. Two charts, so neither hides the other. */
export function PeriodCharts({ rows, unit }: { rows: (Counts & { period: string })[]; unit: "day" | "month" }) {
  const t = useTranslations("insights");
  const format = useFormatter();
  const labelled = rows.map((r) => ({
    ...r,
    id: r.period,
    // A calendar label, not a moment: noon UTC is the same date in Egypt.
    label: format.dateTime(new Date(`${unit === "day" ? r.period : `${r.period}-01`}T12:00:00Z`), {
      timeZone: "Africa/Cairo",
      ...(unit === "day" ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" }),
    }),
  }));
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-semibold">{t("shortagesOverTime")}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-text-2">{t("empty")}</p>
      ) : (
        <>
          <Legend series={["out", "low"]} />
          <Columns rows={labelled} series={["out", "low"]} />
          <h2 className="font-semibold">{t("reportsOverTime")}</h2>
          <Columns rows={labelled} series={["reports"]} />
          <CountsTable first={t("period")} rows={labelled} />
        </>
      )}
    </Card>
  );
}
