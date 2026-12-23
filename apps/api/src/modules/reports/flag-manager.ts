import { Injectable } from '@nestjs/common';
import { ReliabilityCalculator } from './reliability.calculator.js';
import { ReportRepository } from './report.repository.js';

export interface RecordFlag {
  needsCheck: boolean;
  reliability: number;
}

/**
 * FlagManager from PM2 S9: "Needs check" for stock records, without changing their status (21.3).
 * A report counts for 48 hours, and only while it is newer than the pharmacy's last confirmation.
 * So any pharmacist update clears the flag by itself (21.4). M4's ranker takes both values as they are.
 */
@Injectable()
export class FlagManager {
  constructor(private readonly reports: ReportRepository) {}

  async forRecords(records: { id: string; confirmedAt: Date }[]): Promise<Map<string, RecordFlag>> {
    const reports = await this.reports.listActiveFor(records.map((r) => r.id));
    return new Map(
      records.map((r) => {
        const active = reports.filter((x) => x.stockRecordId === r.id && isOpen(x, r)).length;
        return [r.id, { needsCheck: ReliabilityCalculator.needsCheck(active), reliability: ReliabilityCalculator.getReliabilityInput(active) }];
      }),
    );
  }

  /** When each reported record was last reported. The caller compares it with the record's confirmation, see isOpen. */
  async lastReports(productIds?: string[]) {
    return new Map((await this.reports.latestActive(productIds)).map((r) => [r.stockRecordId, r._max.createdAt!]));
  }
}

/** True while the pharmacy has not confirmed or changed the record since the report. */
export const isOpen = (report: { createdAt: Date }, record: { confirmedAt: Date }) => report.createdAt > record.confirmedAt;
