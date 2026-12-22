import { Module } from '@nestjs/common';
import { VerificationModule } from '../verification/verification.module.js';
import { OpeningHoursController } from './opening-hours.controller.js';
import { HoursManager, HoursRepository } from './hours.manager.js';
import { OpeningHoursService } from './opening-hours.service.js';

@Module({
  imports: [VerificationModule],
  controllers: [OpeningHoursController],
  providers: [HoursRepository, HoursManager, OpeningHoursService],
  exports: [OpeningHoursService],
})
export class OpeningHoursModule {}
