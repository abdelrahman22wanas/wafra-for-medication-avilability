import { Injectable } from '@nestjs/common';
import type { OrderStatus, Role } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export const ACTIVE: OrderStatus[] = ['RESERVED', 'READY'];

const items = { select: { productId: true, quantity: true } } as const;
const shown = { id: true, code: true, status: true, cancelledBy: true, createdAt: true, updatedAt: true, items } as const;

/** OrderRepository from PM2 S13: the only place that reads or writes D8. */
@Injectable()
export class OrderRepository {
  constructor(private readonly db: PrismaService) {}

  /** `check` sees the patient's active orders. The lock makes a second request of the same patient wait for the first. */
  create(d: { code: string; patientId: string; pharmacyId: string; productId: string; quantity: number }, check: (active: { pharmacyId: string; items: { productId: string }[] }[]) => void) {
    const { productId, quantity, ...order } = d;
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${d.patientId} FOR UPDATE`;
      check(await tx.order.findMany({ where: { patientId: d.patientId, status: { in: ACTIVE } }, select: { pharmacyId: true, items } }));
      return tx.order.create({ data: { ...order, items: { create: { productId, quantity } } }, select: { id: true, code: true } });
    });
  }

  listForPatient(patientId: string, id?: string) {
    return this.db.order.findMany({
      where: { patientId, id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { ...shown, pharmacy: { select: { id: true, name: true, district: true, address: true, phone: true, latitude: true, longitude: true } } },
    });
  }

  /** Nothing about the patient: the code is enough to hand over the medicine. */
  async listForPharmacy(pharmacyId: string) {
    const [active, past] = await Promise.all([
      this.db.order.findMany({ where: { pharmacyId, status: { in: ACTIVE } }, orderBy: { createdAt: 'asc' }, select: shown }),
      this.db.order.findMany({ where: { pharmacyId, status: { notIn: ACTIVE } }, orderBy: { updatedAt: 'desc' }, take: 20, select: shown }),
    ]);
    return [...active, ...past];
  }

  exists(owner: { patientId: string } | { pharmacyId: string }, id: string) {
    return this.db.order.count({ where: { id, ...owner } });
  }

  /** Changes the order only while it still has one of the `from` statuses, so two people cannot overwrite each other. */
  async move(owner: { patientId: string } | { pharmacyId: string }, id: string, from: OrderStatus[], to: OrderStatus, cancelledBy?: Role) {
    const { count } = await this.db.order.updateMany({ where: { id, ...owner, status: { in: from } }, data: { status: to, cancelledBy } });
    return count === 1;
  }
}
