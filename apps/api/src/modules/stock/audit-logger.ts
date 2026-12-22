import { Inject, Injectable } from '@nestjs/common';
import { productsById, STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { StockRepository } from './stock.repository.js';

/** 17.5 the last 100 changes of one pharmacy, newest first, with the medicine names. */
@Injectable()
export class AuditLogger {
  constructor(
    private readonly repo: StockRepository,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
  ) {}

  async list(pharmacyId: string) {
    const rows = await this.repo.listAudit(pharmacyId);
    const products = await productsById(this.catalogue, rows);
    return rows.map((r) => ({ ...r, product: products.get(r.productId) ?? null }));
  }
}
