import { Module } from '@nestjs/common';
import { ApprovalManager } from './approval.manager.js';
import { ApprovedPharmacyGuard } from './approved-pharmacy.guard.js';
import { PharmacyRepository } from './pharmacy.repository.js';
import { RegistrationManager } from './registration.manager.js';
import { VerificationController } from './verification.controller.js';
import { VerificationService } from './verification.service.js';

/** S2 Pharmacy Verification (owner M1). Import this module to use VerificationService or ApprovedPharmacyGuard. */
@Module({
  controllers: [VerificationController],
  providers: [VerificationService, RegistrationManager, ApprovalManager, PharmacyRepository, ApprovedPharmacyGuard],
  exports: [VerificationService, ApprovedPharmacyGuard],
})
export class VerificationModule {}
