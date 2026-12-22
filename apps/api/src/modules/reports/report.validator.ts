import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { StockService } from '../stock/stock.service.js';
import { VerificationService } from '../verification/verification.service.js';
import { ReportRepository } from './report.repository.js';

export const alreadyReported = () =>
  new ConflictException({ code: 'REPORT_ALREADY_SUBMITTED', message: 'You already reported this record today.' });

/** ReportValidator from PM2 S9: the record is real and visible, and this device has not reported it today (21.1). */
@Injectable()
export class ReportValidator {
  constructor(
    private readonly reports: ReportRepository,
    private readonly stock: StockService,
    private readonly verification: VerificationService,
  ) {}

  async check(stockRecordId: string, deviceId: string, dayKey: string) {
    const [record] = await this.stock.getRecords([stockRecordId]);
    // Patients only see approved pharmacies, so they can only report those.
    if (!record || !(await this.verification.isApproved(record.pharmacyId))) {
      throw new NotFoundException({ code: 'NO_SUCH_RECORD', message: 'Stock record not found.' });
    }
    if (await this.reports.findDuplicate(stockRecordId, deviceId, dayKey)) throw alreadyReported();
    return record;
  }
}
