import { Injectable, NotFoundException } from '@nestjs/common';
import { OpeningHoursService } from '../opening-hours/opening-hours.service.js';
import { FlagManager } from '../reports/flag-manager.js';
import { StockService } from '../stock/stock.service.js';
import { VerificationService } from '../verification/verification.service.js';

/** DetailsProvider from PM2 S7: one approved pharmacy with its hours and what it lists. */
@Injectable()
export class DetailsProvider {
  constructor(
    private readonly verification: VerificationService,
    private readonly hours: OpeningHoursService,
    private readonly stock: StockService,
    private readonly flags: FlagManager,
  ) {}

  async get(id: string) {
    const pharmacy = await this.verification.getApprovedPharmacy(id);
    if (!pharmacy) throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    const [periods, isOpenNow, records] = await Promise.all([this.hours.list(id), this.hours.isOpenNow(id), this.stock.listForPharmacy(id)]);
    const [products, flags] = await Promise.all([this.stock.getProducts(records), this.flags.forRecords(records)]);
    return {
      ...pharmacy,
      isOpenNow,
      hours: periods.map(({ weekday, opensAt, closesAt, isDuty }) => ({ weekday, opensAt, closesAt, isDuty })),
      items: records.map((r) => ({
        stockRecordId: r.id,
        productId: r.productId,
        product: products.get(r.productId) ?? null,
        status: r.status,
        confirmedAt: r.confirmedAt,
        needsCheck: flags.get(r.id)?.needsCheck ?? false,
      })),
    };
  }
}
