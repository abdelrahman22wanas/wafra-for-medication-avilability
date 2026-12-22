import { Injectable } from '@nestjs/common';
import type { CatalogueReader, MedicineSummary } from '@wafra/shared';
import { COMMON_MEDICINES } from './common-medicines.js';
import { ProductRepository, type ProductWithIngredients } from './product.repository.js';
import { searchKey } from './search-key.js';

function summary(p: ProductWithIngredients): MedicineSummary {
  return {
    id: p.id,
    nameEn: p.tradeName,
    nameAr: p.tradeNameAr ?? p.tradeName,
    strength: p.strength,
    form: p.form === 'OTHER' ? null : p.form,
    packSize: p.packSize === null ? null : String(p.packSize),
    activeIngredients: p.ingredients.map((i) => i.activeIngredient.name),
    prescriptionRequired: p.requiresPrescription,
  };
}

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
    return { ...summary(p), barcode: p.barcode, priceAmountPiastres: p.price === null ? null : Math.round(Number(p.price) * 100) };
  }

  async findByBarcode(code: string) {
    const p = await this.products.findByBarcode(code);
    return p && summary(p);
  }

  async listCommon(limit: number) {
    return (await this.products.findMany(COMMON_MEDICINES.slice(0, limit))).map(summary);
  }
}
