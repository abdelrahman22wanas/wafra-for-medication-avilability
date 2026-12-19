import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
@Injectable()
export class InsightsRepository {
  constructor(private readonly db: PrismaService) {}
  async aggregate(from: Date, to: Date, district?: string) {
    const where = { createdAt: { gte: from, lte: to }, ...(district ? { pharmacy: { district } } : {}) };
    const [reports, pharmacies] = await Promise.all([
      this.db.report.groupBy({ by: ['reason'], where, _count: { _all: true } }),
      this.db.pharmacy.findMany({ where: district ? { district } : {}, select: { district: true }, distinct: ['district'] }),
    ]);
    return { from: from.toISOString(), to: to.toISOString(), totalReports: reports.reduce((n, r) => n + r._count._all, 0), byReason: reports.map(r => ({ reason: r.reason, count: r._count._all })), districts: pharmacies.map(p => p.district) };
  }
}
