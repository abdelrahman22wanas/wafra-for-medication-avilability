import { Inject, Injectable } from '@nestjs/common';
import type { Availability, StockReader } from '@wafra/shared';
import type { StockStatus } from '../../generated/prisma/enums.js';
import { OpeningHoursService } from '../opening-hours/opening-hours.service.js';
import { FlagManager, isOpen } from '../reports/flag-manager.js';
import { productsById, STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { StatusUpdater } from './status-updater.js';
import { StockRepository } from './stock.repository.js';

export interface StockSummary {
  productId: string;
  inStock: number;
  /** Of those in stock, how many a patient reported. */
  needsCheck: number;
  low: number;
  out: number;
  total: number;
  latestConfirmedAt: Date | null;
}

/** Exported interface of S8 for M2, M3, M4 and M6. Other modules never touch StockRepository. */
@Injectable()
export class StockService implements StockReader {
  constructor(
    private readonly repo: StockRepository,
    private readonly updater: StatusUpdater,
    private readonly hours: OpeningHoursService,
    private readonly flags: FlagManager,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
  ) {}

  async getSummary(productId: string): Promise<StockSummary> {
    const rows = await this.repo.listApprovedForProduct(productId);
    const latest = rows.reduce<Date | null>(
      (m, r) => (m === null || r.confirmedAt > m ? r.confirmedAt : m), null);
    const inStock = rows.filter((r) => r.status === 'IN_STOCK');
    const flags = await this.flags.forRecords(inStock);
    return {
      productId,
      inStock: inStock.length,
      needsCheck: inStock.filter((r) => flags.get(r.id)?.needsCheck).length,
      low: rows.filter((r) => r.status === 'LOW').length,
      out: rows.filter((r) => r.status === 'OUT').length,
      total: rows.length,
      latestConfirmedAt: latest,
    };
  }

  /** Used by M2's search. A pharmacy without opening hours never counts as open. */
  async countPharmaciesInStock({ productIds, openNow }: { productIds?: string[]; openNow?: boolean }) {
    const pharmacyIds = openNow ? await this.hours.listOpenNow() : undefined;
    const [rows, reported] = await Promise.all([this.repo.countPharmacies({ productIds, pharmacyIds }), this.flags.lastReports(productIds)]);
    const counts = new Map<string, Availability>(rows.map((r) => [r.productId, { inStockCount: r._count._all, needsCheckCount: 0 }]));
    for (const r of reported.size ? await this.repo.listInStock([...reported.keys()], pharmacyIds) : []) {
      const count = counts.get(r.productId);
      if (count && isOpen({ createdAt: reported.get(r.id)! }, r)) count.needsCheckCount++;
    }
    return counts;
  }

  // ─── Used by M6 (reports, saved items, insights) ───────────────────────────

  getRecords(ids: string[]) {
    return this.repo.findByIds(ids);
  }

  /** The approved pharmacies that have a record for this medicine. */
  listForPatients(productId: string) {
    return this.repo.listApprovedWithPharmacy(productId);
  }

  /** What one pharmacy lists, for its page (S7). */
  listForPharmacy(pharmacyId: string) {
    return this.repo.listForPharmacy(pharmacyId);
  }

  /** How many medicines each pharmacy has in stock. */
  countInStock(pharmacyIds: string[]) {
    return this.repo.countInStock(pharmacyIds);
  }

  getProduct(id: string) {
    return this.catalogue.getProduct(id);
  }

  getProducts(rows: { productId: string }[]) {
    return productsById(this.catalogue, rows);
  }

  /** A pharmacist says the record is right (21.5). */
  confirm(pharmacyId: string, userId: string, productId: string) {
    return this.updater.confirm(pharmacyId, userId, productId);
  }

  /** A pharmacist corrects the record (21.5). */
  setStatus(pharmacyId: string, userId: string, productId: string, status: StockStatus) {
    return this.updater.setStatus(pharmacyId, userId, productId, status);
  }

  /** Records that are Low or Out now. */
  listShortages(district?: string) {
    return this.repo.listShortages(district);
  }

  /** Each time a pharmacy changed a medicine to Low or Out in this period. */
  async listShortageChanges(from: Date, to: Date, district?: string) {
    return (await this.repo.listShortageAudits(from, to, district)).filter((a) => a.oldStatus !== a.newStatus);
  }
}
