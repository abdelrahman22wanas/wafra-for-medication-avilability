import { Module } from '@nestjs/common';
import { VerificationModule } from '../verification/verification.module.js';
import { ReportController, PharmacyReportController } from './report.controller.js';
import { ReportRepository } from './report.repository.js';
import { ReportRecorder, ReportInbox, ExpiryScheduler } from './report.service.js';
@Module({ imports: [VerificationModule], controllers: [ReportController, PharmacyReportController], providers: [ReportRepository, ReportRecorder, ReportInbox, ExpiryScheduler], exports: [ReportRepository, ReportRecorder, ReportInbox, ExpiryScheduler] })
export class ReportsModule {}
