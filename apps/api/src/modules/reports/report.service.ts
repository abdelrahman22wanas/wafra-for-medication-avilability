import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ReportRepository } from './report.repository.js';

@Injectable()
export class ReportRecorder {
  constructor(private readonly reports: ReportRepository) {}
  async submit(input: { stockRecordId: string; pharmacyId: string; productId: string; deviceId: string; reason: 'NOT_THERE'|'WRONG_ITEM'|'CLOSED'; note?: string }) {
    const dayKey = new Date().toISOString().slice(0, 10);
    if (await this.reports.findDuplicate(input.stockRecordId, input.deviceId, dayKey)) {
      throw new ConflictException({ code: 'REPORT_ALREADY_SUBMITTED', message: 'You already reported this record today.' });
    }
    return this.reports.create({ ...input, dayKey });
  }
}
@Injectable()
export class ReportInbox {
  constructor(private readonly reports: ReportRepository) {}
  list(pharmacyId: string) { return this.reports.inbox(pharmacyId); }
  async resolve(id: string, pharmacyId: string) {
    const result = await this.reports.resolve(id, pharmacyId);
    if (!result.count) throw new NotFoundException({ code: 'REPORT_NOT_FOUND', message: 'Active report not found.' });
    return { ok: true };
  }
}
@Injectable()
export class ExpiryScheduler {
  constructor(private readonly reports: ReportRepository) {}
  expire() { return this.reports.expire(new Date(Date.now() - 48 * 60 * 60 * 1000)); }
}
