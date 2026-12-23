import { cairoDay, cairoDayStart } from '../../common/cairo.js';
import type { ReportReason } from '../../generated/prisma/enums.js';

type InDistrict = { pharmacy: { district: string } };
export interface InsightsData {
  /** Records that are Low or Out now. */
  shortages: (InDistrict & { productId: string; status: string })[];
  /** Each time a medicine was changed to Low or Out in the period. */
  changes: (InDistrict & { newStatus: string; createdAt: Date })[];
  reports: (InDistrict & { productId: string; reason: ReportReason; createdAt: Date })[];
}
export interface Counts {
  out: number;
  low: number;
  reports: number;
}

const DAY = 86_400_000;
const add = (map: Map<string, Counts>, key: string, field: keyof Counts) => {
  const row = map.get(key) ?? { out: 0, low: 0, reports: 0 };
  row[field]++;
  map.set(key, row);
};
const field = (status: string) => (status === 'OUT' ? 'out' : 'low');

/** Aggregator from PM2 S12: counts only, so nothing in the result points to a patient (24.1). */
export class Aggregator {
  static aggregate(d: InsightsData, from: Date, to: Date) {
    const byDistrict = new Map<string, Counts>();
    for (const s of d.shortages) add(byDistrict, s.pharmacy.district, field(s.status));
    for (const r of d.reports) add(byDistrict, r.pharmacy.district, 'reports');

    const byMedicine = new Map<string, Counts>();
    for (const s of d.shortages) add(byMedicine, s.productId, field(s.status));
    for (const r of d.reports) if (byMedicine.has(r.productId)) add(byMedicine, r.productId, 'reports');

    // Days for about a month, months for anything longer.
    const unit = to.getTime() - from.getTime() <= 32 * DAY ? ('day' as const) : ('month' as const);
    const key = (at: Date) => cairoDay(at).slice(0, unit === 'day' ? 10 : 7);
    const byPeriod = new Map<string, Counts>();
    if (unit === 'day') {
      for (let day = cairoDay(from); day <= cairoDay(to); day = cairoDay(cairoDayStart(day, 1))) byPeriod.set(day, { out: 0, low: 0, reports: 0 });
    }
    for (const c of d.changes) add(byPeriod, key(c.createdAt), field(c.newStatus));
    for (const r of d.reports) add(byPeriod, key(r.createdAt), 'reports');

    const reasons = new Map<ReportReason, number>();
    for (const r of d.reports) reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1);
    return {
      outNow: d.shortages.filter((s) => s.status === 'OUT').length,
      lowNow: d.shortages.filter((s) => s.status === 'LOW').length,
      totalReports: d.reports.length,
      byReason: [...reasons].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
      byDistrict: [...byDistrict].map(([district, c]) => ({ district, ...c })).sort((a, b) => b.out - a.out || b.low - a.low || a.district.localeCompare(b.district)),
      /** Only medicines that are out or low somewhere now, the worst first. */
      byMedicine: [...byMedicine].map(([productId, c]) => ({ productId, ...c })).sort((a, b) => b.out - a.out || b.low - a.low || b.reports - a.reports || a.productId.localeCompare(b.productId)),
      unit,
      byPeriod: [...byPeriod].map(([period, c]) => ({ period, ...c })).sort((a, b) => a.period.localeCompare(b.period)),
    };
  }

  /** One row for each month and district. */
  static byMonth(d: { changes: InsightsData['changes']; reports: Omit<InsightsData['reports'][number], 'productId'>[] }) {
    const rows = new Map<string, Counts>();
    const key = (at: Date, district: string) => `${cairoDay(at).slice(0, 7)}|${district}`;
    for (const c of d.changes) add(rows, key(c.createdAt, c.pharmacy.district), field(c.newStatus));
    for (const r of d.reports) add(rows, key(r.createdAt, r.pharmacy.district), 'reports');
    return [...rows].sort(([a], [b]) => a.localeCompare(b)).map(([k, c]) => ({ month: k.slice(0, 7), district: k.slice(8), ...c }));
  }
}
