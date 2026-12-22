import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { PharmacyStatus } from '../../generated/prisma/enums.js';
import { PharmacyRepository } from './pharmacy.repository.js';

/** ApprovalManager from PM2 S2: what the health authority admin does. */
@Injectable()
export class ApprovalManager {
  constructor(private readonly pharmacies: PharmacyRepository) {}

  list(status?: PharmacyStatus) {
    return this.pharmacies.list(status);
  }

  async licenseFile(pharmacyId: string) {
    const p = await this.pharmacies.findLicenseFile(pharmacyId);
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
    const status = await this.pharmacies.statusOf(pharmacyId);
    if (!status) throw new NotFoundException({ code: 'NO_SUCH_PHARMACY', message: 'Pharmacy not found.' });
    if (!allowedFrom.includes(status)) {
      throw new ConflictException({
        code: 'WRONG_STATUS',
        message: `A ${status.toLowerCase()} pharmacy cannot be ${decision.toLowerCase()}.`,
      });
    }
    return this.pharmacies.saveDecision(pharmacyId, adminId, decision, reason);
  }
}
