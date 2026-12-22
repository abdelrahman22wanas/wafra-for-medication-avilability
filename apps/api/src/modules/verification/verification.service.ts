import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PharmacyStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface LicenseFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface RegisterPharmacyInput {
  name: string;
  licenseNumber: string;
  phone: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
}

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

/**
 * S2 Pharmacy Verification (owner M1): RegistrationManager, ApprovalManager and PharmacyRepository from PM2.
 * Other modules use only `isApproved()` and `findForOwner()` (team rule 11).
 */
@Injectable()
export class VerificationService {
  constructor(private readonly db: PrismaService) {}

  /** True only for an APPROVED pharmacy. M5 calls this before every stock write. */
  async isApproved(pharmacyId: string): Promise<boolean> {
    const p = await this.db.pharmacy.findUnique({ where: { id: pharmacyId }, select: { status: true } });
    return p?.status === 'APPROVED';
  }

  findForOwner(userId: string) {
    return this.db.pharmacy.findUnique({ where: { ownerId: userId }, select: pharmacyFields });
  }

  /** Name and map position, for restock alerts near a patient (M5). null if there is no such pharmacy. */
  async getPharmacyLocation(pharmacyId: string): Promise<{ name: string; lat: number; lng: number } | null> {
    const p = await this.db.pharmacy.findUnique({
      where: { id: pharmacyId },
      select: { name: true, latitude: true, longitude: true },
    });
    return p && { name: p.name, lat: p.latitude, lng: p.longitude };
  }

  // ─── RegistrationManager ──────────────────────────────────────────────────

  /** UC12 step 1. A rejected pharmacy may fix its data and submit again. */
  async register(ownerId: string, input: RegisterPharmacyInput, file: LicenseFile | undefined) {
    if (!file) {
      throw new BadRequestException({ code: 'LICENSE_FILE_REQUIRED', message: 'Attach the license as a PDF, JPG or PNG, up to 3 MB.' });
    }
    const existing = await this.db.pharmacy.findUnique({ where: { ownerId } });
    if (existing && existing.status !== 'REJECTED') {
      throw new ConflictException({ code: 'ALREADY_REGISTERED', message: 'Your pharmacy is already registered.' });
    }
    const sameLicense = await this.db.pharmacy.findUnique({ where: { licenseNumber: input.licenseNumber } });
    if (sameLicense && sameLicense.ownerId !== ownerId) {
      throw new ConflictException({ code: 'LICENSE_TAKEN', message: 'Another pharmacy uses this license number.' });
    }

    const data = {
      ...input,
      licenseFile: new Uint8Array(file.buffer),
      licenseFileName: file.originalname,
      licenseFileType: file.mimetype,
      status: 'PENDING' as const,
    };
    return this.db.pharmacy.upsert({
      where: { ownerId },
      create: { ownerId, ...data },
      update: data,
      select: pharmacyFields,
    });
  }

  /** What the pharmacist sees on /pharmacy/pending. */
  async statusForOwner(ownerId: string) {
    const pharmacy = await this.db.pharmacy.findUnique({
      where: { ownerId },
      select: {
        ...pharmacyFields,
        decisions: { orderBy: { createdAt: 'desc' }, take: 1, select: { decision: true, reason: true, createdAt: true } },
      },
    });
    if (!pharmacy) return { status: 'NONE' as const, pharmacy: null, lastDecision: null };
    const { decisions, ...rest } = pharmacy;
    return { status: pharmacy.status, pharmacy: rest, lastDecision: decisions[0] ?? null };
  }

  // ─── ApprovalManager ──────────────────────────────────────────────────────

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

  async licenseFile(pharmacyId: string) {
    const p = await this.db.pharmacy.findUnique({
      where: { id: pharmacyId },
      select: { licenseFile: true, licenseFileName: true, licenseFileType: true },
    });
    if (!p?.licenseFile) throw new NotFoundException({ code: 'NO_LICENSE_FILE', message: 'No license file for this pharmacy.' });
    return { data: Buffer.from(p.licenseFile), name: p.licenseFileName ?? 'license', type: p.licenseFileType ?? 'application/octet-stream' };
  }

  approve(pharmacyId: string, adminId: string) {
    return this.decide(pharmacyId, adminId, 'APPROVED', null, ['PENDING', 'SUSPENDED']);
  }

  reject(pharmacyId: string, adminId: string, reason: string) {
    return this.decide(pharmacyId, adminId, 'REJECTED', reason, ['PENDING']);
  }

  private async decide(
    pharmacyId: string,
    adminId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason: string | null,
    allowedFrom: PharmacyStatus[],
  ) {
    const pharmacy = await this.db.pharmacy.findUnique({ where: { id: pharmacyId }, select: { status: true } });
    if (!pharmacy) throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    if (!allowedFrom.includes(pharmacy.status)) {
      throw new ConflictException({
        code: 'WRONG_STATUS',
        message: `A ${pharmacy.status.toLowerCase()} pharmacy cannot be ${decision.toLowerCase()}.`,
      });
    }
    const [updated] = await this.db.$transaction([
      this.db.pharmacy.update({ where: { id: pharmacyId }, data: { status: decision }, select: pharmacyFields }),
      this.db.verificationDecision.create({ data: { pharmacyId, adminId, decision, reason } }),
    ]);
    return updated;
  }
}
