import { Injectable, NotFoundException } from '@nestjs/common';
import { StockService } from '../stock/stock.service.js';
import { VerificationService } from '../verification/verification.service.js';
import { SavedRepository } from './saved.repository.js';

/** SavedItemManager from PM2 S10: saved medicines and pharmacies with their availability now (23.1 to 23.4). */
@Injectable()
export class SavedItemManager {
  constructor(
    private readonly saved: SavedRepository,
    private readonly stock: StockService,
    private readonly verification: VerificationService,
  ) {}

  async list(userId: string) {
    const { medicines, pharmacies } = await this.saved.list(userId);
    const [products, summaries, counts] = await Promise.all([
      this.stock.getProducts(medicines),
      Promise.all(medicines.map((m) => this.stock.getSummary(m.productId))),
      this.stock.countInStock(pharmacies.map((p) => p.pharmacyId)),
    ]);
    const inStock = new Map(counts.map((c) => [c.pharmacyId, c._count._all]));
    return {
      medicines: medicines.map((m, i) => ({ ...m, product: products.get(m.productId) ?? null, inStock: summaries[i].inStock, needsCheck: summaries[i].needsCheck, low: summaries[i].low })),
      pharmacies: pharmacies.map((p) => ({ ...p, inStock: inStock.get(p.pharmacyId) ?? 0 })),
    };
  }

  async saveMedicine(userId: string, productId: string) {
    if (!(await this.stock.getProduct(productId))) throw new NotFoundException({ code: 'NO_SUCH_MEDICINE', message: 'Medicine not found.' });
    return this.saved.saveMedicine(userId, productId);
  }

  async savePharmacy(userId: string, pharmacyId: string) {
    if (!(await this.verification.isApproved(pharmacyId))) throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    return this.saved.savePharmacy(userId, pharmacyId);
  }

  removeMedicine(userId: string, productId: string) {
    return this.saved.removeMedicine(userId, productId);
  }

  removePharmacy(userId: string, pharmacyId: string) {
    return this.saved.removePharmacy(userId, pharmacyId);
  }
}
