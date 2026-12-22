import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type { PharmacyStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Public fields of a pharmacy, without the license file bytes. */
const pharmacyFields = {
  id: true,
  name: true,
  licenseNumber: true,
  phone: true,
  address: true,
  district: true,
  latitude: true,
  longitude: true,
  status: true,
  licenseFileName: true,
  createdAt: true,
  updatedAt: true,
} as const;

/** PharmacyRepository from PM2 S2: the only place that reads or writes pharmacies and decisions (D2). */
@Injectable()
export class PharmacyRepository {
  constructor(private readonly db: PrismaService) {}

  async statusOf(id: string): Promise<PharmacyStatus | null> {
    const p = await this.db.pharmacy.findUnique({ where: { id }, select: { status: true } });
    return p?.status ?? null;
  }

  findLocation(id: string) {
    return this.db.pharmacy.findUnique({ where: { id }, select: { name: true, latitude: true, longitude: true } });
  }

  findApproved(id: string) {
    return this.db.pharmacy.findFirst({
      where: { id, status: 'APPROVED' },
      select: { id: true, name: true, phone: true, address: true, district: true, latitude: true, longitude: true },
    });
  }

  listApproved() {
    return this.db.pharmacy.findMany({
      where: { status: 'APPROVED' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, address: true, district: true, latitude: true, longitude: true },
    });
  }

  findByOwner(ownerId: string) {
    return this.db.pharmacy.findUnique({ where: { ownerId }, select: pharmacyFields });
  }

  findByOwnerWithLastDecision(ownerId: string) {
    return this.db.pharmacy.findUnique({
      where: { ownerId },
      select: {
        ...pharmacyFields,
        decisions: { orderBy: { createdAt: 'desc' }, take: 1, select: { decision: true, reason: true, createdAt: true } },
      },
    });
  }

  findOwnerOfLicense(licenseNumber: string) {
    return this.db.pharmacy.findUnique({ where: { licenseNumber }, select: { ownerId: true } });
  }

  saveForOwner(ownerId: string, data: Omit<Prisma.PharmacyUncheckedCreateInput, 'ownerId'>) {
    return this.db.pharmacy.upsert({ where: { ownerId }, create: { ownerId, ...data }, update: data, select: pharmacyFields });
  }

  list(status?: PharmacyStatus) {
    return this.db.pharmacy.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'asc' },
      select: {
        ...pharmacyFields,
        owner: { select: { phone: true } },
        decisions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { decision: true, reason: true, createdAt: true, admin: { select: { name: true } } },
        },
      },
    });
  }

  findLicenseFile(id: string) {
    return this.db.pharmacy.findUnique({
      where: { id },
      select: { licenseFile: true, licenseFileName: true, licenseFileType: true },
    });
  }

  /** The new status and its audit row are saved together. */
  async saveDecision(pharmacyId: string, adminId: string, decision: 'APPROVED' | 'REJECTED', reason: string | null) {
    const [updated] = await this.db.$transaction([
      this.db.pharmacy.update({ where: { id: pharmacyId }, data: { status: decision }, select: pharmacyFields }),
      this.db.verificationDecision.create({ data: { pharmacyId, adminId, decision, reason } }),
    ]);
    return updated;
  }
}
