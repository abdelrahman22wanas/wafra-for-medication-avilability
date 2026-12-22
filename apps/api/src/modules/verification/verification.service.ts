import { Injectable } from '@nestjs/common';
import { PharmacyRepository } from './pharmacy.repository.js';

/** What S2 offers to the other modules (team rule 11). They never use its managers or repository. */
@Injectable()
export class VerificationService {
  constructor(private readonly pharmacies: PharmacyRepository) {}

  /** True only for an APPROVED pharmacy. M5 calls this before every stock write. */
  async isApproved(pharmacyId: string): Promise<boolean> {
    return (await this.pharmacies.statusOf(pharmacyId)) === 'APPROVED';
  }

  findForOwner(userId: string) {
    return this.pharmacies.findByOwner(userId);
  }
}
