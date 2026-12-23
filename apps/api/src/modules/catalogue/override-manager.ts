import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { NOT_IN_STOCK, STOCK_READER, type StockReader } from '@wafra/shared';
import type { EquivalenceOverrideAction } from '../../generated/prisma/enums.js';
import { EquivalenceEngine, type MedicineRecord } from './equivalence-engine.js';
import { ProductRepository, type ProductWithIngredients } from './product.repository.js';
import { summary } from './product-summary.js';

const SHOWN = 50;
const notFound = () => new NotFoundException({ code: 'NO_SUCH_MEDICINE', message: 'Medicine not found.' });

const record = (p: ProductWithIngredients): MedicineRecord => ({
  id: p.id, name: p.tradeName, strength: p.strength, form: p.form, ingredientIds: p.ingredients.map((i) => i.activeIngredientId),
});

/** OverrideManager from PM2 S4: what the engine computes, plus what an admin confirmed, minus what an admin excluded. */
@Injectable()
export class OverrideManager {
  private readonly engine = new EquivalenceEngine();

  constructor(
    private readonly products: ProductRepository,
    @Inject(STOCK_READER) private readonly stock: StockReader,
  ) {}

  /** For patients (10.3 to 10.5). It never replaces the medicine they asked for. */
  async alternatives(productId: string) {
    const compared = (await this.compare(productId)).others.filter((o) => (o.decision ? o.decision.action === 'CONFIRM' : o.difference === null));
    const inStock = await this.stock.countPharmaciesInStock({ productIds: compared.map((o) => o.product.id) });
    const all = compared
      .map((o) => ({ ...summary(o.product), availability: inStock.get(o.product.id) ?? NOT_IN_STOCK }))
      .sort((a, b) => b.availability.inStockCount - a.availability.inStockCount || a.nameEn.localeCompare(b.nameEn));
    return { total: all.length, alternatives: all.slice(0, SHOWN) };
  }

  /** For admins: every medicine with the same ingredients, and why each one counts or does not. */
  async review(productId: string) {
    const { target, others } = await this.compare(productId);
    const rank = (o: (typeof others)[number]) => (o.decision ? 0 : o.difference === null ? 1 : o.difference === 'NOT_COMPLETE' ? 2 : 3);
    return {
      medicine: summary(target),
      total: others.length,
      others: others
        .sort((a, b) => rank(a) - rank(b) || a.product.tradeName.localeCompare(b.product.tradeName))
        .slice(0, SHOWN * 4)
        .map((o) => ({ medicine: summary(o.product), difference: o.difference, decision: o.decision ?? null })),
    };
  }

  recent() {
    return this.products.recentOverrides(30);
  }

  async decide(productId: string, targetProductId: string, action: EquivalenceOverrideAction, reason: string | null, adminId: string) {
    if (productId === targetProductId) throw new BadRequestException({ code: 'SAME_MEDICINE', message: 'Choose two different medicines.' });
    const pair = await this.products.findMany([productId, targetProductId]);
    if (pair.length !== 2) throw notFound();
    if (action === 'CONFIRM' && !this.engine.sameIngredients(record(pair[0]), record(pair[1]))) {
      throw new ConflictException({ code: 'DIFFERENT_INGREDIENTS', message: 'These medicines do not have the same active ingredients.' });
    }
    await this.products.saveOverride(productId, targetProductId, action, reason, adminId);
    return { ok: true };
  }

  private async compare(productId: string) {
    const target = await this.products.find(productId);
    if (!target) throw notFound();
    const [others, overrides] = await Promise.all([
      this.products.withSameIngredients(productId, target.ingredients.map((i) => i.activeIngredientId)),
      this.products.overridesOf(productId),
    ]);
    const decisions = new Map(overrides.map((o) => [
      o.productId === productId ? o.targetProductId : o.productId,
      { action: o.action, reason: o.reason, at: o.updatedAt, by: o.admin.name },
    ]));
    return {
      target,
      others: others.map((product) => ({ product, difference: this.engine.difference(record(target), record(product)), decision: decisions.get(product.id) })),
    };
  }
}
