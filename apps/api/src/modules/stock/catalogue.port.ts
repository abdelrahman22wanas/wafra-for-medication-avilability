import type { CatalogueReader } from '@wafra/shared';

/** What the stock module needs from the catalogue (S4). */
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

const toStock = (m: { id: string; nameEn: string; nameAr: string }): CatalogueProduct => ({
  id: m.id,
  tradeName: m.nameEn,
  tradeNameAr: m.nameAr,
});

export const stockCatalogue = (catalogue: CatalogueReader): StockCatalogue => ({
  getProduct: async (id) => {
    const m = await catalogue.getProduct(id);
    return m && toStock(m);
  },
  queryIndex: async (q, limit) => (await catalogue.queryIndex(q, limit)).map(toStock),
});
