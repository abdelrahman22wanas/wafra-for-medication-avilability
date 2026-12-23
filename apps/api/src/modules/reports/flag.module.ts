import { Module } from '@nestjs/common';
import { FlagManager } from './flag-manager.js';
import { ReportRepository } from './report.repository.js';

/** On its own, so the stock module can read the flags without importing ReportsModule, which imports stock. */
@Module({ providers: [ReportRepository, FlagManager], exports: [ReportRepository, FlagManager] })
export class FlagModule {}
