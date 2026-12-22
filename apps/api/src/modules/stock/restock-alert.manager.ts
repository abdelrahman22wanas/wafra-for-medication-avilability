import { Injectable, NotFoundException } from '@nestjs/common';
import { StockRepository } from './stock.repository.js';
import { PushClient } from './push-client.js';
import { VerificationService } from '../verification/verification.service.js';
import { ALERT_COOLDOWN_MS, haversineKm, isCoolingDown } from './stock.rules.js';

@Injectable()
export class RestockAlertManager {
  constructor(
    private readonly repo: StockRepository,
    private readonly push: PushClient,
    private readonly verification: VerificationService,
  ) {}

  create(userId: string, d: { productId: string; radiusKm: number; lat: number; lng: number }) {
    return this.repo.createAlert({ userId, ...d });
  }
  list(userId: string) {
    return this.repo.listAlerts(userId);
  }
  async update(id: string, userId: string, radiusKm: number) {
    const r = await this.repo.updateAlert(id, userId, radiusKm);
    if (r.count === 0) throw new NotFoundException('Alert not found');
    return { id, radiusKm };
  }
  async remove(id: string, userId: string) {
    const r = await this.repo.deleteAlert(id, userId);
    if (r.count === 0) throw new NotFoundException('Alert not found');
  }
  notifications(userId: string) {
    return this.repo.listNotifications(userId);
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
