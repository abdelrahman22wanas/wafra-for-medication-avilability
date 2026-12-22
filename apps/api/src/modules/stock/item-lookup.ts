import { Inject, Injectable } from '@nestjs/common';
import { StockRepository } from './stock.repository.js';
import { STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';

@Injectable()
export class ItemLookup {
  constructor(
    private readonly repo: StockRepository,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
  ) {}

  /** GET /stock/items?q= : catalogue search joined with this pharmacy's current status. */
  async search(pharmacyId: string, q: string) {
    const products = await this.catalogue.queryIndex(q, 20);
    const records = await this.repo.listForProducts(pharmacyId, products.map((p) => p.id));
    const byProduct = new Map(records.map((r) => [r.productId, r]));
    return products.map((p) => ({
      product: p,
      status: byProduct.get(p.id)?.status ?? null,
      confirmedAt: byProduct.get(p.id)?.confirmedAt ?? null,
    }));
  }
}
