import { Injectable } from '@nestjs/common';
import type { StockStatus } from '@prisma/client';
import { StockRepository } from './stock.repository';
import { VerificationService } from '../verification/verification.service';
import { RestockAlertManager } from './restock-alert.manager';
import { CatalogueService } from '../catalogue/catalogue.service';
import { isStaleUpdate } from './stock.rules';
import { ForbiddenException } from '@nestjs/common';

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
    private readonly catalogue: CatalogueService,
    private readonly alerts: RestockAlertManager,
  ) {}

  /** POST /stock/sync : apply queued offline updates in order, newest wins (17.3). */
  async sync(pharmacyId: string, userId: string, updates: QueuedUpdate[]) {
    if (!(await this.verification.isApproved(pharmacyId))) {
      throw new ForbiddenException('Pharmacy is not approved');
    }
    const ordered = [...updates].sort(
      (a, b) => a.clientTimestamp.getTime() - b.clientTimestamp.getTime(),
    );
    const applied: string[] = [];
    const skipped: string[] = [];
    for (const u of ordered) {
      const existing = await this.repo.findRecord(pharmacyId, u.productId);
      if (isStaleUpdate(existing?.updatedAt ?? null, u.clientTimestamp)) {
        skipped.push(u.productId);
        continue;
      }
      await this.repo.applyChange({
        pharmacyId, userId, productId: u.productId, status: u.status,
        action: 'SYNC', oldStatus: existing?.status ?? null,
      });
      if (u.status === 'IN_STOCK') {
        const p = await this.catalogue.getProduct(u.productId);
        await this.alerts.onInStock(pharmacyId, u.productId, p?.tradeNameEn ?? p?.tradeNameAr ?? '');
      }
      applied.push(u.productId);
    }
    return { applied, skipped };
  }
}
