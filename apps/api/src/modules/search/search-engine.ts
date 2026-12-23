import { Inject, Injectable } from '@nestjs/common';
import { type Availability, CATALOGUE_READER, NOT_IN_STOCK, STOCK_READER, type CatalogueReader, type StockReader, type MedicineSummary, type SearchResultItem, normalizeQuery } from '@wafra/shared';
import { ResultCache } from './result-cache.js';

export interface SearchParams {
  q: string;
  inStock?: boolean;
  openNow?: boolean;
  lat?: number;
  lng?: number;
}

const LIMIT = 20;

const withCounts = (products: MedicineSummary[], counts: Map<string, Availability>): SearchResultItem[] =>
  products.map((m) => ({ ...m, availability: counts.get(m.id) ?? NOT_IN_STOCK }));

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

    const items = p.inStock || p.openNow ? await this.available(normalized, p.openNow) : await this.all(normalized);
    this.cache.set(key, items);
    return items;
  }

  private async all(q: string) {
    const products = await this.catalogue.queryIndex(q, LIMIT);
    const counts = await this.stock.countPharmaciesInStock({ productIds: products.map((m) => m.id) });
    return withCounts(products, counts);
  }

  /** Stock first, then names: filtering the best 20 names would miss medicines further down the list. */
  private async available(q: string, openNow?: boolean) {
    const counts = await this.stock.countPharmaciesInStock({ openNow });
    if (!counts.size) return [];
    return withCounts(await this.catalogue.queryIndex(q, LIMIT, [...counts.keys()]), counts);
  }

  private cacheKey(normalized: string, p: SearchParams): string {
    const loc = p.lat != null && p.lng != null ? `${p.lat.toFixed(2)},${p.lng.toFixed(2)}` : '-';
    return [normalized, p.inStock ? 'S' : '-', p.openNow ? 'O' : '-', loc].join('|');
  }
}
