import { Inject, Injectable } from '@nestjs/common';
import { STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { StockRepository } from './stock.repository.js';

@Injectable()
export class ConfirmationFeed {
  constructor(
    private readonly repo: StockRepository,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
  ) {}
  /** GET /stock/recent : recently confirmed items for the two-tap screen. */
  async recent(pharmacyId: string) {
    const records = await this.repo.listRecent(pharmacyId, 10);
    const rows = await Promise.all(records.map(async (r) => ({ ...r, product: await this.catalogue.getProduct(r.productId) })));
    return rows.filter((r) => r.product !== null);
  }
}
