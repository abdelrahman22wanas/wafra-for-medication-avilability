import { Module } from '@nestjs/common';
import { ApprovedPharmacyGuard } from './approved-pharmacy.guard.js';
import { VerificationController } from './verification.controller.js';
import { VerificationService } from './verification.service.js';

/** S2 Pharmacy Verification (owner M1). Import this module to use VerificationService or ApprovedPharmacyGuard. */
@Module({
  controllers: [VerificationController],
  providers: [VerificationService, ApprovedPharmacyGuard],
  exports: [VerificationService, ApprovedPharmacyGuard],
})
export class VerificationModule {}
