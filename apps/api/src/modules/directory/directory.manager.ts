import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { OpeningHoursService } from '../opening-hours/opening-hours.service.js';
import { StockService } from '../stock/stock.service.js';
import { VerificationService } from '../verification/verification.service.js';
import { DIRECTORY_REPOSITORY } from './directory.repository.js';
import type { DirectoryRepository, ListedFilter } from './directory.repository.js';

/** DirectoryManager from PM2 S3 (UC13), and the list of pharmacies that patients can look through. */
@Injectable()
export class DirectoryManager {
  constructor(
    @Inject(DIRECTORY_REPOSITORY)
    private readonly repository: DirectoryRepository,
    private readonly verification: VerificationService,
    private readonly stock: StockService,
    private readonly hours: OpeningHoursService,
  ) {}

  list(status?: string) {
    return this.repository.findAll(status);
  }

  suspend(id: string, adminId: string, reason: string) {
    return this.repository.suspend(id, adminId, reason);
  }

  reactivate(id: string, adminId: string) {
    return this.repository.reactivate(id, adminId);
  }

  correctDetails(id: string, data: Record<string, unknown>) {
    if (!data || Object.keys(data).length === 0) {
      throw new BadRequestException('No update data provided');
    }

    return this.repository.update(id, data);
  }

  /** Pharmacies that joined Wafra, so their stock is known. */
  async onWafra() {
    const pharmacies = await this.verification.listApprovedPharmacies();
    const [open, inStock] = await Promise.all([this.hours.listOpenNow(), this.stock.countInStock(pharmacies.map((p) => p.id))]);
    const count = new Map(inStock.map((r) => [r.pharmacyId, r._count._all]));
    return pharmacies.map((p) => ({ ...p, isOpenNow: open.includes(p.id), inStock: count.get(p.id) ?? 0 }));
  }

  /** The official list of Matrouh. These have not joined Wafra. */
  async listed(filter: ListedFilter) {
    const [found, areas] = await Promise.all([this.repository.findListed(filter), this.repository.countAreas()]);
    return { ...found, areas };
  }
}
