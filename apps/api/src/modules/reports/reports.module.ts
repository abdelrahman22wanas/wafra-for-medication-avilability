import { Module } from '@nestjs/common';
import { OpeningHoursModule } from '../opening-hours/opening-hours.module.js';
import { StockModule } from '../stock/stock.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { FlagManager } from './flag-manager.js';
import { PharmacyReportController, ReportController } from './report.controller.js';
import { ReportRepository } from './report.repository.js';
import { ExpiryScheduler, ReportInbox, ReportRecorder } from './report.service.js';
import { ReportValidator } from './report.validator.js';

@Module({
  imports: [VerificationModule, StockModule, OpeningHoursModule],
  controllers: [ReportController, PharmacyReportController],
  providers: [ReportRepository, ReportValidator, ReportRecorder, FlagManager, ReportInbox, ExpiryScheduler],
  exports: [FlagManager], // for M4's ranker
})
export class ReportsModule {}
