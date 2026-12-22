import { ConflictException, Injectable, Logger, NotFoundException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { cairoDay } from '../../common/cairo.js';
import { VerificationService } from '../verification/verification.service.js';
import { ReportRepository } from './report.repository.js';

@Injectable()
export class ReportRecorder {
  constructor(
    private readonly reports: ReportRepository,
    private readonly verification: VerificationService,
  ) {}
  async submit(input: { stockRecordId: string; pharmacyId: string; productId: string; deviceId: string; reason: 'NOT_THERE'|'WRONG_ITEM'|'CLOSED'; note?: string }) {
    // Patients only see approved pharmacies, so they can only report those.
    if (!(await this.verification.isApproved(input.pharmacyId))) {
      throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    }
    const dayKey = cairoDay(new Date());
    if (await this.reports.findDuplicate(input.stockRecordId, input.deviceId, dayKey)) {
      throw new ConflictException({ code: 'REPORT_ALREADY_SUBMITTED', message: 'You already reported this record today.' });
    }
    try {
      return await this.reports.create({ ...input, dayKey });
    } catch (e) {
      const code = (e as { code?: string }).code;
      // P2002: the same report arrived twice at the same time and the other one was saved first.
      if (code === 'P2002') {
        throw new ConflictException({ code: 'REPORT_ALREADY_SUBMITTED', message: 'You already reported this record today.' });
      }
      // P2003: the pharmacy was deleted in the meantime.
      if (code === 'P2003') throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
      throw e;
    }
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
export class ExpiryScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(ExpiryScheduler.name);
  private timer?: NodeJS.Timeout;
  constructor(private readonly reports: ReportRepository) {}

  /** Closes reports older than 48 hours, every hour. Lists already hide them, so a late run shows nothing wrong. */
  onModuleInit() {
    this.timer = setInterval(() => void this.run(), 60 * 60 * 1000);
    this.timer.unref();
  }
  onModuleDestroy() { clearInterval(this.timer); }

  private async run() {
    try {
      const { count } = await this.expire();
      if (count) this.log.log(`${count} reports expired`);
    } catch (e) {
      this.log.error('Could not expire old reports; the next run tries again.', e);
    }
  }
  expire() { return this.reports.expire(new Date(Date.now() - 48 * 60 * 60 * 1000)); }
}
