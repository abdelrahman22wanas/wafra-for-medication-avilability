import { Module } from '@nestjs/common';
import { OpeningHoursModule } from '../opening-hours/opening-hours.module.js';
import { StockModule } from '../stock/stock.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { FlagModule } from './flag.module.js';
import { PharmacyReportController, ReportController } from './report.controller.js';
import { ExpiryScheduler, ReportInbox, ReportRecorder } from './report.service.js';
import { ReportValidator } from './report.validator.js';

@Module({
  imports: [FlagModule, VerificationModule, StockModule, OpeningHoursModule],
  controllers: [ReportController, PharmacyReportController],
  providers: [ReportValidator, ReportRecorder, ReportInbox, ExpiryScheduler],
  exports: [FlagModule],
})
export class ReportsModule {}
