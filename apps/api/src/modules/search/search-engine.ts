import { Inject, Injectable } from '@nestjs/common';
import { CATALOGUE_READER, STOCK_READER, type CatalogueReader, type StockReader, type SearchResultItem, normalizeQuery } from '@wafra/shared';
import { ResultCache } from './result-cache.js';

export interface SearchParams {
  q: string;
  inStock?: boolean;
  openNow?: boolean;
  lat?: number;
  lng?: number;
}

@Injectable()
export class SearchEngine {
  private readonly cache = new ResultCache<SearchResultItem[]>(60_000);

  constructor(
    @Inject(CATALOGUE_READER) private readonly catalogue: CatalogueReader,
    @Inject(STOCK_READER) private readonly stock: StockReader,
  ) {}

  /** Max 20 results, cached 60 s per (query, filters, rounded location). */
  async search(p: SearchParams): Promise<SearchResultItem[]> {
    const normalized = normalizeQuery(p.q);
    if (!normalized) return [];
    const key = this.cacheKey(normalized, p);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const products = await this.catalogue.queryIndex(normalized, 20);
    let items: SearchResultItem[] = await Promise.all(
      products.map(async (m) => ({
        ...m,
        availability: await this.stock.getSummary(m.id, p.lat, p.lng),
      })),
    );

    if (p.inStock) items = items.filter((i) => (i.availability?.inStockCount ?? 0) > 0);
    if (p.openNow) {
      const flags = await Promise.all(items.map((i) => this.stock.hasOpenPharmacyInStock(i.id, p.lat, p.lng)));
      items = items.filter((_, idx) => flags[idx]);
    }
    items = items.slice(0, 20);
    this.cache.set(key, items);
    return items;
  }

  private cacheKey(normalized: string, p: SearchParams): string {
    const loc = p.lat != null && p.lng != null ? `${p.lat.toFixed(2)},${p.lng.toFixed(2)}` : '-';
    return [normalized, p.inStock ? 'S' : '-', p.openNow ? 'O' : '-', loc].join('|');
  }
}
