import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PharmacyRepository } from './pharmacy.repository.js';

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

/** RegistrationManager from PM2 S2: what the pharmacist does. */
@Injectable()
export class RegistrationManager {
  constructor(private readonly pharmacies: PharmacyRepository) {}

  /** UC12 step 1. A rejected pharmacy may fix its data and submit again. */
  async register(ownerId: string, input: RegisterPharmacyInput, file: LicenseFile | undefined) {
    if (!file) {
      throw new BadRequestException({ code: 'LICENSE_FILE_REQUIRED', message: 'Attach the license as a PDF, JPG or PNG, up to 3 MB.' });
    }
    const existing = await this.pharmacies.findByOwner(ownerId);
    if (existing && existing.status !== 'REJECTED') {
      throw new ConflictException({ code: 'ALREADY_REGISTERED', message: 'Your pharmacy is already registered.' });
    }
    const sameLicense = await this.pharmacies.findOwnerOfLicense(input.licenseNumber);
    if (sameLicense && sameLicense.ownerId !== ownerId) {
      throw new ConflictException({ code: 'LICENSE_TAKEN', message: 'Another pharmacy uses this license number.' });
    }

    return this.pharmacies.saveForOwner(ownerId, {
      ...input,
      licenseFile: new Uint8Array(file.buffer),
      licenseFileName: file.originalname,
      licenseFileType: file.mimetype,
      status: 'PENDING' as const,
    });
  }

  /** What the pharmacist sees on /pharmacy/pending. */
  async statusForOwner(ownerId: string) {
    const pharmacy = await this.pharmacies.findByOwnerWithLastDecision(ownerId);
    if (!pharmacy) return { status: 'NONE' as const, pharmacy: null, lastDecision: null };
    const { decisions, ...rest } = pharmacy;
    return { status: pharmacy.status, pharmacy: rest, lastDecision: decisions[0] ?? null };
  }
}
