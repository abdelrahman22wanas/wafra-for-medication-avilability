import { Module } from '@nestjs/common';
import { OpeningHoursController } from './opening-hours.controller';
import { HoursManager, HoursRepository } from './hours.manager';
import { OpeningHoursService } from './opening-hours.service';

@Module({
  controllers: [OpeningHoursController],
  providers: [HoursRepository, HoursManager, OpeningHoursService],
  exports: [OpeningHoursService],
})
export class OpeningHoursModule {}
