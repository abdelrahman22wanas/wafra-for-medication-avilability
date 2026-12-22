import { Module } from '@nestjs/common';
import { OpeningHoursModule } from '../opening-hours/opening-hours.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { DetailsProvider } from './details-provider.js';
import { PharmacyDetailsController } from './pharmacy-details.controller.js';

/** S7 Pharmacy Details (owner M4). */
@Module({
  imports: [VerificationModule, OpeningHoursModule, ReportsModule],
  controllers: [PharmacyDetailsController],
  providers: [DetailsProvider],
})
export class PharmacyDetailsModule {}
