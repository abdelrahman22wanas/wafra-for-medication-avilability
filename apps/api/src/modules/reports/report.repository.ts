import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ReportRepository {
  constructor(private readonly db: PrismaService) {}
  create(data: { stockRecordId: string; pharmacyId: string; productId: string; deviceId: string; reason: 'NOT_THERE'|'WRONG_ITEM'|'CLOSED'; note?: string; dayKey: string }) {
    return this.db.report.create({ data: { ...data, needsCheck: true } });
  }
  findDuplicate(stockRecordId: string, deviceId: string, dayKey: string) {
    return this.db.report.findUnique({ where: { stockRecordId_deviceId_dayKey: { stockRecordId, deviceId, dayKey } } });
  }
  inbox(pharmacyId: string) {
    return this.db.report.findMany({ where: { pharmacyId, active: true, createdAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } }, orderBy: { createdAt: 'desc' },
      // Never the device ID: a pharmacy could use it to link the reports of one patient.
      select: { id: true, stockRecordId: true, productId: true, reason: true, note: true, needsCheck: true, createdAt: true } });
  }
  findActive(id: string, pharmacyId: string) {
    return this.db.report.findFirst({ where: { id, pharmacyId, active: true } });
  }
  resolve(id: string, pharmacyId: string) {
    return this.db.report.updateMany({ where: { id, pharmacyId, active: true }, data: { active: false, needsCheck: false } });
  }
  listActiveFor(stockRecordIds: string[]) {
    return this.db.report.findMany({
      where: { stockRecordId: { in: stockRecordIds }, active: true, createdAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } },
      select: { stockRecordId: true, createdAt: true },
    });
  }
  expire(cutoff: Date) {
    return this.db.report.updateMany({ where: { active: true, createdAt: { lt: cutoff } }, data: { active: false, needsCheck: false } });
  }
}
