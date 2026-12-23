import { Injectable } from '@nestjs/common';
import { StockService } from '../stock/stock.service.js';
import { Aggregator } from './aggregator.js';
import { toCsv } from './csv.js';
import { InsightsRepository } from './insights.repository.js';

/** The dashboard names this many medicines; the total says how many there are. */
const MEDICINES_SHOWN = 10;

/** DashboardProvider from PM2 S12 (24.1, 24.2). */
@Injectable()
export class DashboardProvider {
  constructor(private readonly data: InsightsRepository, private readonly stock: StockService) {}

  async dashboard(from: Date, to: Date, district?: string) {
    const [shortages, changes, reports, districts] = await Promise.all([
      this.stock.listShortages(district),
      this.stock.listShortageChanges(from, to, district),
      this.data.reports(from, to, district),
      this.data.districts(),
    ]);
    const { byMedicine, ...counts } = Aggregator.aggregate({ shortages, changes, reports }, from, to);
    const top = byMedicine.slice(0, MEDICINES_SHOWN);
    const products = await this.stock.getProducts(top);
    return {
      from: from.toISOString(),
      to: to.toISOString(),
      districts,
      ...counts,
      medicinesShort: byMedicine.length,
      byMedicine: top.map((m) => ({ ...m, product: products.get(m.productId) ?? null })),
    };
  }
}

/** MonthlyExporter from PM2 S12: one CSV row for each month and district (24.3). */
@Injectable()
export class MonthlyExporter {
  constructor(private readonly data: InsightsRepository, private readonly stock: StockService) {}

  async csv(from: Date, to: Date, district?: string) {
    const [changes, reports] = await Promise.all([this.stock.listShortageChanges(from, to, district), this.data.reports(from, to, district)]);
    const rows = Aggregator.byMonth({ changes, reports });
    return toCsv([['month', 'district', 'marked_out', 'marked_low', 'reports'], ...rows.map((r) => [r.month, r.district, String(r.out), String(r.low), String(r.reports)])]);
  }
}
