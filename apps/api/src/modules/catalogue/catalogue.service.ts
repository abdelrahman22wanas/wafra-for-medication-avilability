import { Injectable } from '@nestjs/common';
import { type CatalogueReader, isMedicineUse } from '@wafra/shared';
import { COMMON_MEDICINES } from './common-medicines.js';
import { summary } from './product-summary.js';
import { type Gap, ProductRepository } from './product.repository.js';
import { searchKey } from './search-key.js';

/** Exported interface of S4 for search, information, stock, reports and saved items. */
@Injectable()
export class CatalogueService implements CatalogueReader {
  constructor(private readonly products: ProductRepository) {}

  async queryIndex(q: string, limit: number, among?: string[]) {
    return (await this.products.search(searchKey(q), limit, among)).map(summary);
  }

  async getProduct(id: string) {
    const p = await this.products.find(id);
    if (!p) return null;
    return { ...summary(p), barcode: p.barcode, manufacturer: p.manufacturer, uses: p.uses.filter(isMedicineUse), priceAmountPiastres: p.price === null ? null : Math.round(Number(p.price) * 100) };
  }

  async findByBarcode(code: string) {
    const p = await this.products.findByBarcode(code);
    return p && summary(p);
  }

  async listCommon(limit: number) {
    return (await this.products.findMany(COMMON_MEDICINES.slice(0, limit))).map(summary);
  }

  // ─── For admins (UC16) ─────────────────────────────────────────────────────

  async listForAdmin(filter: { q?: string; missing?: Gap; page: number }) {
    const { products, ...rest } = await this.products.page(filter);
    return { ...rest, medicines: products.map((p) => ({ ...summary(p), barcode: p.barcode, manufacturer: p.manufacturer, price: p.price === null ? null : Number(p.price) })) };
  }

  listChanges(id: string) {
    return this.products.listChanges(id);
  }

  listImports() {
    return this.products.listImports();
  }
}
