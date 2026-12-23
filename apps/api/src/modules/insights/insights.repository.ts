import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class InsightsRepository {
  constructor(private readonly db: PrismaService) {}

  /** Never the note or the device ID: insights are anonymous. */
  reports(from: Date, to: Date, district?: string) {
    return this.db.report.findMany({
      where: { createdAt: { gte: from, lte: to }, pharmacy: { district } },
      select: { productId: true, reason: true, createdAt: true, pharmacy: { select: { district: true } } },
    });
  }

  async districts() {
    const rows = await this.db.pharmacy.findMany({ orderBy: { district: 'asc' }, select: { district: true }, distinct: ['district'] });
    return rows.map((r) => r.district);
  }
}
