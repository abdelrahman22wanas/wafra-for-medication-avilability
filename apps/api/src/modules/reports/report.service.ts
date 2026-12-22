import { Injectable, Logger, NotFoundException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { cairoDay } from '../../common/cairo.js';
import type { ReportReason, StockStatus } from '../../generated/prisma/enums.js';
import { OpeningHoursService } from '../opening-hours/opening-hours.service.js';
import { AvailabilityAggregator } from '../stock/availability-aggregator.js';
import { StockService } from '../stock/stock.service.js';
import { FlagManager, isOpen } from './flag-manager.js';
import { ReportRepository } from './report.repository.js';
import { alreadyReported, ReportValidator } from './report.validator.js';

@Injectable()
export class ReportRecorder {
  constructor(
    private readonly reports: ReportRepository,
    private readonly validator: ReportValidator,
  ) {}

  async submit(input: { stockRecordId: string; deviceId: string; reason: ReportReason; note?: string }) {
    const dayKey = cairoDay(new Date());
    const { pharmacyId, productId } = await this.validator.check(input.stockRecordId, input.deviceId, dayKey);
    try {
      const { id } = await this.reports.create({ ...input, pharmacyId, productId, dayKey });
      return { id };
    } catch (e) {
      // P2002: the same report arrived twice at the same time and the other one was saved first.
      if ((e as { code?: string }).code === 'P2002') throw alreadyReported();
      throw e;
    }
  }
}

@Injectable()
export class ReportInbox {
  constructor(
    private readonly reports: ReportRepository,
    private readonly stock: StockService,
    private readonly flags: FlagManager,
    private readonly hours: OpeningHoursService,
  ) {}

  /**
   * What a patient sees for one medicine and can report, best first: pharmacies that have it, then the freshest and
   * most reliable. Payment never plays a part.
   * The browser sorts by distance itself, so a patient's position never reaches the server.
   */
  async listRecords(productId: string) {
    const records = await this.stock.listForPatients(productId);
    const [flags, open] = await Promise.all([this.flags.forRecords(records), this.hours.listOpenNow()]);
    const shown = records.map((r) => ({
      stockRecordId: r.id,
      pharmacyId: r.pharmacyId,
      productId: r.productId,
      pharmacyName: r.pharmacy.name,
      district: r.pharmacy.district,
      address: r.pharmacy.address,
      latitude: r.pharmacy.latitude,
      longitude: r.pharmacy.longitude,
      status: r.status,
      confirmedAt: r.confirmedAt,
      isOpenNow: open.includes(r.pharmacyId),
      needsCheck: flags.get(r.id)?.needsCheck ?? false,
      reliability: flags.get(r.id)?.reliability,
    }));
    const byPharmacy = new Map(shown.map((r) => [r.pharmacyId, r]));
    return new AvailabilityAggregator().aggregate(shown).pharmacies.map(({ pharmacyId, freshness }) => {
      const { reliability: _, productId: __, ...r } = byPharmacy.get(pharmacyId)!;
      return { ...r, freshness };
    });
  }

  /** Open reports of one pharmacy, with the medicine and its status now. */
  async list(pharmacyId: string) {
    const reports = await this.reports.inbox(pharmacyId);
    const [records, products] = await Promise.all([
      this.stock.getRecords([...new Set(reports.map((r) => r.stockRecordId))]),
      this.stock.getProducts(reports),
    ]);
    const byId = new Map(records.map((r) => [r.id, r]));
    return reports.flatMap((r) => {
      const record = byId.get(r.stockRecordId);
      return record && isOpen(r, record) ? [{ ...r, product: products.get(r.productId) ?? null, status: record.status }] : [];
    });
  }

  /** Without a status the pharmacist says the record is right; with one they correct it (21.5). */
  async resolve(id: string, pharmacyId: string, userId: string, status?: StockStatus) {
    const report = await this.reports.findActive(id, pharmacyId);
    if (!report) throw new NotFoundException({ code: 'REPORT_NOT_FOUND', message: 'Active report not found.' });
    if (status) await this.stock.setStatus(pharmacyId, userId, report.productId, status);
    // "Pharmacy was closed" says nothing about the shelf, so it must not refresh the stock time.
    else if (report.reason !== 'CLOSED') await this.stock.confirm(pharmacyId, userId, report.productId);
    await this.reports.resolve(id, pharmacyId);
    return { ok: true };
  }
}

@Injectable()
export class ExpiryScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(ExpiryScheduler.name);
  private timer?: NodeJS.Timeout;
  constructor(private readonly reports: ReportRepository) {}

  /** Closes reports older than 48 hours, at start and then every hour. Lists already hide them, so a late run shows nothing wrong. */
  onModuleInit() {
    void this.run();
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
