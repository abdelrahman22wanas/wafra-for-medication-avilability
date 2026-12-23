import { ConflictException, Injectable } from '@nestjs/common';
import type { StockAction, StockStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface StockChange {
  pharmacyId: string;
  productId: string;
  userId: string;
  status: StockStatus;
  action: StockAction;
  oldStatus: StockStatus | null;
  /** When the pharmacist really checked the shelf. Offline updates pass the time on the phone. */
  confirmedAt?: Date;
}

/** StockRepository from PM2 S8: the only place that reads or writes D5. */
@Injectable()
export class StockRepository {
  constructor(private readonly db: PrismaService) {}

  findRecord(pharmacyId: string, productId: string) {
    return this.db.stockRecord.findUnique({ where: { pharmacyId_productId: { pharmacyId, productId } } });
  }

  listForProducts(pharmacyId: string, productIds: string[]) {
    return this.db.stockRecord.findMany({ where: { pharmacyId, productId: { in: productIds } } });
  }

  listRecent(pharmacyId: string, limit: number) {
    return this.db.stockRecord.findMany({ where: { pharmacyId }, orderBy: { confirmedAt: 'desc' }, take: limit });
  }

  listApprovedForProduct(productId: string) {
    return this.db.stockRecord.findMany({ where: { productId, pharmacy: { status: 'APPROVED' } } });
  }

  findByIds(ids: string[]) {
    return this.db.stockRecord.findMany({ where: { id: { in: ids } } });
  }

  listApprovedWithPharmacy(productId: string) {
    return this.db.stockRecord.findMany({
      where: { productId, pharmacy: { status: 'APPROVED' } },
      include: { pharmacy: { select: { name: true, district: true, address: true, latitude: true, longitude: true } } },
      orderBy: { confirmedAt: 'desc' },
    });
  }

  listForPharmacy(pharmacyId: string) {
    return this.db.stockRecord.findMany({ where: { pharmacyId }, orderBy: { confirmedAt: 'desc' }, take: 300 });
  }

  countInStock(pharmacyIds: string[]) {
    return this.db.stockRecord.groupBy({
      by: ['pharmacyId'],
      where: { pharmacyId: { in: pharmacyIds }, status: 'IN_STOCK' },
      _count: { _all: true },
    });
  }

  /** How many approved pharmacies have each medicine in stock. */
  countPharmacies(filter: { productIds?: string[]; pharmacyIds?: string[] }) {
    return this.db.stockRecord.groupBy({
      by: ['productId'],
      where: { status: 'IN_STOCK', pharmacy: { status: 'APPROVED' }, productId: { in: filter.productIds }, pharmacyId: { in: filter.pharmacyIds } },
      _count: { _all: true },
    });
  }

  /** Which of these records count as in stock for patients. */
  listInStock(ids: string[], pharmacyIds?: string[]) {
    return this.db.stockRecord.findMany({
      where: { id: { in: ids }, status: 'IN_STOCK', pharmacy: { status: 'APPROVED' }, pharmacyId: { in: pharmacyIds } },
      select: { id: true, productId: true, confirmedAt: true },
    });
  }

  /** Medicines that someone follows: who has them, and where. */
  listApprovedForProducts(productIds: string[]) {
    return this.db.stockRecord.findMany({
      where: { productId: { in: productIds }, status: { in: ['IN_STOCK', 'LOW'] }, pharmacy: { status: 'APPROVED' } },
      select: { id: true, productId: true, status: true, confirmedAt: true, pharmacy: { select: { latitude: true, longitude: true } } },
    });
  }

  listShortages(district?: string) {
    return this.db.stockRecord.findMany({
      where: { status: { in: ['LOW', 'OUT'] }, pharmacy: { status: 'APPROVED', district } },
      select: { productId: true, status: true, pharmacy: { select: { district: true } } },
    });
  }

  listShortageAudits(from: Date, to: Date, district?: string) {
    return this.db.stockAudit.findMany({
      where: { createdAt: { gte: from, lte: to }, newStatus: { in: ['LOW', 'OUT'] }, action: { in: ['UPDATE', 'SYNC'] }, undone: false, pharmacy: { district } },
      select: { oldStatus: true, newStatus: true, createdAt: true, pharmacy: { select: { district: true } } },
    });
  }

  /** Saves the record and its audit row together, so neither can exist without the other. */
  applyChange(c: StockChange) {
    const { pharmacyId, productId, userId, status, action, oldStatus } = c;
    const confirmedAt = c.confirmedAt ?? new Date();
    const key = { pharmacyId_productId: { pharmacyId, productId } };
    return this.db.$transaction(async (tx) => {
      const before = await tx.stockRecord.findUnique({ where: key });
      const record = await tx.stockRecord.upsert({
        where: key,
        create: { pharmacyId, productId, status, confirmedAt, updatedById: userId },
        update: { status, confirmedAt, updatedById: userId },
      });
      const audit = await tx.stockAudit.create({
        data: { pharmacyId, productId, userId, action, oldStatus, newStatus: status, oldConfirmedAt: before?.confirmedAt ?? null },
      });
      return { record, audit };
    });
  }

  findAudit(id: string) {
    return this.db.stockAudit.findUnique({ where: { id } });
  }

  listAudit(pharmacyId: string, limit = 100) {
    return this.db.stockAudit.findMany({ where: { pharmacyId }, orderBy: { createdAt: 'desc' }, take: limit });
  }

  /** Puts the old status and confirmation time back. A record that did not exist before is removed. */
  revert(r: {
    auditId: string;
    pharmacyId: string;
    productId: string;
    userId: string;
    restoreTo: StockStatus | null;
    fromStatus: StockStatus;
    oldConfirmedAt: Date | null;
  }) {
    const { pharmacyId, productId } = r;
    return this.db.$transaction(async (tx) => {
      const claimed = await tx.stockAudit.updateMany({ where: { id: r.auditId, undone: false }, data: { undone: true } });
      if (claimed.count === 0) throw new ConflictException({ code: 'ALREADY_UNDONE', message: 'Already undone.' });
      if (r.restoreTo === null) {
        await tx.stockRecord.deleteMany({ where: { pharmacyId, productId } });
      } else {
        await tx.stockRecord.update({
          where: { pharmacyId_productId: { pharmacyId, productId } },
          data: { status: r.restoreTo, updatedById: r.userId, ...(r.oldConfirmedAt ? { confirmedAt: r.oldConfirmedAt } : {}) },
        });
      }
      await tx.stockAudit.create({
        data: { pharmacyId, productId, userId: r.userId, action: 'UNDO', oldStatus: r.fromStatus, newStatus: r.restoreTo ?? r.fromStatus },
      });
    });
  }

  createAlert(d: { userId: string; productId: string; radiusKm: number; lat: number; lng: number }) {
    const { userId, productId, ...where } = d;
    return this.db.restockAlert.upsert({
      where: { userId_productId: { userId, productId } },
      create: d,
      update: where,
    });
  }

  listAlerts(userId: string) {
    return this.db.restockAlert.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  updateAlert(id: string, userId: string, radiusKm: number) {
    return this.db.restockAlert.updateMany({ where: { id, userId }, data: { radiusKm } });
  }

  deleteAlert(id: string, userId: string) {
    return this.db.restockAlert.deleteMany({ where: { id, userId } });
  }

  alertsForProduct(productId: string) {
    return this.db.restockAlert.findMany({ where: { productId } });
  }

  lastNotification(userId: string, productId: string, pharmacyId: string) {
    return this.db.notification.findFirst({ where: { userId, productId, pharmacyId }, orderBy: { createdAt: 'desc' } });
  }

  createNotification(d: { userId: string; productId: string; pharmacyId: string; message: string }) {
    return this.db.notification.create({ data: { ...d, type: 'RESTOCK' } });
  }

  listNotifications(userId: string) {
    return this.db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
  }
}
