import { Inject, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import type { StockStatus } from '../../generated/prisma/enums.js';
import { StockRepository } from './stock.repository.js';
import { VerificationService } from '../verification/verification.service.js';
import { STOCK_CATALOGUE, type StockCatalogue } from './catalogue.port.js';
import { RestockAlertManager } from './restock-alert.manager.js';
import { UNDO_WINDOW_MS } from './stock.rules.js';

@Injectable()
export class StatusUpdater {
  constructor(
    private readonly repo: StockRepository,
    private readonly verification: VerificationService,
    @Inject(STOCK_CATALOGUE) private readonly catalogue: StockCatalogue,
    private readonly alerts: RestockAlertManager,
  ) {}

  private async assertApproved(pharmacyId: string) {
    if (!(await this.verification.isApproved(pharmacyId))) {
      throw new ForbiddenException('Pharmacy is not approved');
    }
  }

  /** PUT /stock/:productId : change status (17.1). */
  async setStatus(pharmacyId: string, userId: string, productId: string, status: StockStatus) {
    await this.assertApproved(pharmacyId);
    const product = await this.catalogue.getProduct(productId);
    if (!product) throw new NotFoundException('Product not found');

    const existing = await this.repo.findRecord(pharmacyId, productId);
    const { record, audit } = await this.repo.applyChange({
      pharmacyId, productId, userId, status,
      action: 'UPDATE',
      oldStatus: existing?.status ?? null,
    });
    if (status === 'IN_STOCK') {
      await this.alerts.onInStock(pharmacyId, productId, product.tradeName);
    }
    return {
      record,
      updateId: audit.id,
      undoExpiresAt: new Date(audit.createdAt.getTime() + UNDO_WINDOW_MS),
    };
  }

  /** POST /stock/:productId/confirm : refresh the time only, status unchanged (17.4). */
  async confirm(pharmacyId: string, userId: string, productId: string) {
    await this.assertApproved(pharmacyId);
    const existing = await this.repo.findRecord(pharmacyId, productId);
    if (!existing) throw new NotFoundException('No stock record to confirm');
    const { record, audit } = await this.repo.applyChange({
      pharmacyId, productId, userId,
      status: existing.status,
      action: 'CONFIRM',
      oldStatus: existing.status,
    });
    if (existing.status === 'IN_STOCK') {
      const product = await this.catalogue.getProduct(productId);
      await this.alerts.onInStock(pharmacyId, productId, product?.tradeName ?? '');
    }
    return { record, updateId: audit.id };
  }
}
