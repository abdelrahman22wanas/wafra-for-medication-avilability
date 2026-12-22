import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Period, validatePeriods } from './period-validator.js';
import { OpenNowCalculator } from './open-now-calculator.js';

@Injectable()
export class HoursRepository {
  constructor(private readonly prisma: PrismaService) {}
  list(pharmacyId: string) {
    return this.prisma.openingHours.findMany({
      where: { pharmacyId }, orderBy: [{ weekday: 'asc' }, { opensAt: 'asc' }],
    });
  }
  listAll() {
    return this.prisma.openingHours.findMany();
  }
  replace(pharmacyId: string, periods: Period[]) {
    return this.prisma.$transaction([
      this.prisma.openingHours.deleteMany({ where: { pharmacyId } }),
      this.prisma.openingHours.createMany({ data: periods.map((p) => ({ ...p, pharmacyId })) }),
    ]);
  }
}

@Injectable()
export class HoursManager {
  private readonly calc = new OpenNowCalculator();
  constructor(private readonly repo: HoursRepository) {}

  get(pharmacyId: string) {
    return this.repo.list(pharmacyId);
  }

  async save(pharmacyId: string, periods: Period[]) {
    const errors = validatePeriods(periods);
    if (errors.length) throw new BadRequestException({ code: 'INVALID_HOURS', message: 'These opening hours are not valid.', errors });
    await this.repo.replace(pharmacyId, periods);
    return this.repo.list(pharmacyId);
  }

  /** The ids of all pharmacies that are open. */
  async listOpenNow(at: Date = new Date()): Promise<string[]> {
    const byPharmacy = new Map<string, Period[]>();
    for (const r of await this.repo.listAll()) byPharmacy.set(r.pharmacyId, [...(byPharmacy.get(r.pharmacyId) ?? []), r]);
    return [...byPharmacy].filter(([, periods]) => this.calc.calculate(periods, at)).map(([id]) => id);
  }

  async isOpenNow(pharmacyId: string, at: Date = new Date()): Promise<boolean> {
    const rows = await this.repo.list(pharmacyId);
    return this.calc.calculate(rows, at);
  }
}
