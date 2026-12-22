import { Injectable } from '@nestjs/common';
import { StockRepository } from './stock.repository.js';

export interface StockSummary {
  productId: string;
  inStock: number;
  low: number;
  out: number;
  total: number;
  latestConfirmedAt: Date | null;
}

/** Exported interface of S8 for M2, M3, M4 and M6. Other modules never touch StockRepository. */
@Injectable()
export class StockService {
  constructor(private readonly repo: StockRepository) {}

  async getSummary(productId: string): Promise<StockSummary> {
    const rows = await this.repo.listApprovedForProduct(productId);
    const latest = rows.reduce<Date | null>(
      (m, r) => (m === null || r.confirmedAt > m ? r.confirmedAt : m), null);
    return {
      productId,
      inStock: rows.filter((r) => r.status === 'IN_STOCK').length,
      low: rows.filter((r) => r.status === 'LOW').length,
      out: rows.filter((r) => r.status === 'OUT').length,
      total: rows.length,
      latestConfirmedAt: latest,
    };
  }

  /** Used by M6 (resolve a report by fixing the record). */
  findRecord(pharmacyId: string, productId: string) {
    return this.repo.findRecord(pharmacyId, productId);
  }
}
