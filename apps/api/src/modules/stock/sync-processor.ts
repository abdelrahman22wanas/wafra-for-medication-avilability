import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { StockStatus } from '../../generated/prisma/enums.js';
import { StockRepository } from './stock.repository.js';
import { VerificationService } from '../verification/verification.service.js';
import { RestockAlertManager } from './restock-alert.manager.js';
import { STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { isStaleUpdate } from './stock.rules.js';

export interface QueuedUpdate {
  productId: string;
  status: StockStatus;
  clientTimestamp: Date;
}

@Injectable()
export class SyncProcessor {
  constructor(
    private readonly repo: StockRepository,
    private readonly verification: VerificationService,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
    private readonly alerts: RestockAlertManager,
  ) {}

  /** POST /stock/sync : apply queued offline updates in order, newest wins (17.3). */
  async sync(pharmacyId: string, userId: string, updates: QueuedUpdate[], now = new Date()) {
    if (!(await this.verification.isApproved(pharmacyId))) {
      throw new ForbiddenException('Pharmacy is not approved');
    }
    const ordered = [...updates].sort(
      (a, b) => a.clientTimestamp.getTime() - b.clientTimestamp.getTime(),
    );
    const applied: string[] = [];
    const skipped: string[] = [];
    for (const u of ordered) {
      const product = await this.catalogue.getProduct(u.productId);
      // A phone clock that runs ahead must not make an update look newer than it can be.
      const confirmedAt = u.clientTimestamp > now ? now : u.clientTimestamp;
      const existing = await this.repo.findRecord(pharmacyId, u.productId);
      // Compare confirmation times, not updatedAt: updatedAt is the time of this sync, so a second,
      // newer update of the same medicine in one batch would look old and be dropped.
      if (!product || isStaleUpdate(existing?.confirmedAt ?? null, confirmedAt)) {
        skipped.push(u.productId);
        continue;
      }
      await this.repo.applyChange({
        pharmacyId, userId, productId: u.productId, status: u.status,
        action: 'SYNC', oldStatus: existing?.status ?? null, confirmedAt,
      });
      if (u.status === 'IN_STOCK') {
        await this.alerts.onInStock(pharmacyId, u.productId, product.tradeName);
      }
      applied.push(u.productId);
    }
    return { applied, skipped };
  }
}
