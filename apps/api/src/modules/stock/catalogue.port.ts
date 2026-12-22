import { ServiceUnavailableException } from '@nestjs/common';
import { config } from '../../common/config.js';

/**
 * What the stock module needs from M3's catalogue (S3). When M3's CatalogueModule is merged,
 * provide STOCK_CATALOGUE from it in stock.module.ts and delete the stand-ins below.
 */
export interface CatalogueProduct {
  id: string;
  tradeName: string;
  tradeNameAr: string | null;
}

export interface StockCatalogue {
  /** null when the product does not exist. */
  getProduct(id: string): Promise<CatalogueProduct | null>;
  queryIndex(q: string, limit: number): Promise<CatalogueProduct[]>;
}

export const STOCK_CATALOGUE = Symbol('STOCK_CATALOGUE');

/** The medicines of these rows, each asked for once. */
export async function productsById(catalogue: StockCatalogue, rows: { productId: string }[]) {
  const ids = [...new Set(rows.map((r) => r.productId))];
  const found = await Promise.all(ids.map((id) => catalogue.getProduct(id)));
  return new Map(ids.map((id, i) => [id, found[i]]));
}

const SAMPLES: CatalogueProduct[] = [
  { id: 'p1', tradeName: 'Panadol', tradeNameAr: 'بنادول' },
  { id: 'p2', tradeName: 'Panadol Extra', tradeNameAr: 'بنادول اكسترا' },
];

const sampleCatalogue: StockCatalogue = {
  getProduct: async (id) => SAMPLES.find((p) => p.id === id) ?? null,
  queryIndex: async (q, limit) => {
    const needle = q.trim().toLowerCase();
    return SAMPLES.filter((p) => p.tradeName.toLowerCase().includes(needle) || p.tradeNameAr?.includes(needle)).slice(0, limit);
  },
};

const unavailable = async (): Promise<never> => {
  throw new ServiceUnavailableException({ code: 'CATALOGUE_UNAVAILABLE', message: 'The medicine catalogue is not available yet.' });
};

/** Sample medicines for development; production refuses instead of showing made-up ones. */
export const catalogueStandIn = (): StockCatalogue =>
  config.isProduction ? { getProduct: unavailable, queryIndex: unavailable } : sampleCatalogue;
