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

  /** Name and map position, for restock alerts near a patient (M5). null if there is no such pharmacy. */
  async getPharmacyLocation(pharmacyId: string): Promise<{ name: string; lat: number; lng: number } | null> {
    const p = await this.pharmacies.findLocation(pharmacyId);
    return p && { name: p.name, lat: p.latitude, lng: p.longitude };
  }
}
