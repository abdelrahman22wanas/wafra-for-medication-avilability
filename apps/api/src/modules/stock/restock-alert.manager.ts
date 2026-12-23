import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { productsById, STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { StockRepository } from './stock.repository.js';
import { PushClient } from './push-client.js';
import { FlagManager } from '../reports/flag-manager.js';
import { VerificationService } from '../verification/verification.service.js';
import { ALERT_COOLDOWN_MS, haversineKm, isCoolingDown } from './stock.rules.js';

@Injectable()
export class RestockAlertManager {
  constructor(
    private readonly repo: StockRepository,
    private readonly push: PushClient,
    private readonly verification: VerificationService,
    private readonly flags: FlagManager,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
  ) {}

  async create(userId: string, d: { productId: string; radiusKm: number; lat: number; lng: number }) {
    await this.product(d.productId);
    return this.repo.createAlert({ userId, ...d });
  }
  /** 22.4 followed medicines, with their names and how many pharmacies inside the radius have them now. */
  async list(userId: string) {
    const alerts = await this.repo.listAlerts(userId);
    const [products, records] = await Promise.all([productsById(this.catalogue, alerts), this.repo.listApprovedForProducts(alerts.map((a) => a.productId))]);
    const flags = await this.flags.forRecords(records);
    return alerts.map((a) => {
      const near = records.filter((r) => r.productId === a.productId && haversineKm(a.lat, a.lng, r.pharmacy.latitude, r.pharmacy.longitude) <= a.radiusKm);
      const inStock = near.filter((r) => r.status === 'IN_STOCK');
      return {
        ...a,
        product: products.get(a.productId) ?? null,
        availability: { inStock: inStock.length, needsCheck: inStock.filter((r) => flags.get(r.id)?.needsCheck).length, low: near.length - inStock.length },
      };
    });
  }
  async product(id: string) {
    const product = await this.catalogue.getProduct(id);
    if (!product) throw new NotFoundException({ code: 'NO_SUCH_MEDICINE', message: 'Medicine not found.' });
    return product;
  }
  async update(id: string, userId: string, radiusKm: number) {
    const r = await this.repo.updateAlert(id, userId, radiusKm);
    if (r.count === 0) throw new NotFoundException({ code: 'NO_SUCH_ALERT', message: 'Alert not found.' });
    return { id, radiusKm };
  }
  async remove(id: string, userId: string) {
    const r = await this.repo.deleteAlert(id, userId);
    if (r.count === 0) throw new NotFoundException({ code: 'NO_SUCH_ALERT', message: 'Alert not found.' });
  }
  /** With the names, so the app can write the text in the patient's language. */
  async notifications(userId: string) {
    // Every restock notification names a medicine and a pharmacy; the columns are optional for later types.
    const rows = (await this.repo.listNotifications(userId)).flatMap(({ productId, pharmacyId, ...r }) =>
      productId && pharmacyId ? [{ ...r, productId, pharmacyId }] : [],
    );
    const products = await productsById(this.catalogue, rows);
    const pharmacyIds = [...new Set(rows.map((r) => r.pharmacyId))];
    const places = await Promise.all(pharmacyIds.map((id) => this.verification.getPharmacyLocation(id)));
    const names = new Map(pharmacyIds.map((id, i) => [id, places[i]?.name ?? null]));
    return rows.map((r) => ({ ...r, product: products.get(r.productId) ?? null, pharmacyName: names.get(r.pharmacyId) ?? null }));
  }

  /**
   * Called when a record becomes/gets confirmed IN_STOCK (22.1 to 22.4).
   * One notification per (user, medicine, pharmacy) per 24 h.
   * Returns the number of notifications created.
   */
  async onInStock(pharmacyId: string, productId: string, productName: string, now = new Date()) {
    const loc = await this.verification.getPharmacyLocation(pharmacyId); // {name, lat, lng}
    if (!loc) return 0;
    const alerts = await this.repo.alertsForProduct(productId);
    let created = 0;
    for (const a of alerts) {
      if (haversineKm(a.lat, a.lng, loc.lat, loc.lng) > a.radiusKm) continue;
      const last = await this.repo.lastNotification(a.userId, productId, pharmacyId);
      if (isCoolingDown(last?.createdAt ?? null, now)) continue;
      await this.push.send({
        userId: a.userId,
        productId,
        pharmacyId,
        message: `${productName} is back in stock at ${loc.name}`,
      });
      created++;
    }
    return created;
  }
}
export { ALERT_COOLDOWN_MS };
