import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Roles } from '../../common/auth.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { ApprovedPharmacyGuard, CurrentPharmacy } from '../verification/approved-pharmacy.guard.js';
import { HoursManager } from './hours.manager.js';

const PutHoursSchema = z.object({
  periods: z.array(z.object({
    weekday: z.number().int().min(0).max(6),
    opensAt: z.string(),
    closesAt: z.string(),
    isDuty: z.boolean().default(false),
  })).max(60),
});

@ApiTags('hours')
@Controller('hours')
@Roles('PHARMACIST')
@UseGuards(ApprovedPharmacyGuard)
export class OpeningHoursController {
  constructor(private readonly hours: HoursManager) {}

  @Get()
  get(@CurrentPharmacy() pharmacy: { id: string }) {
    return this.hours.get(pharmacy.id);
  }

  @Put()
  put(@CurrentPharmacy() pharmacy: { id: string }, @Body(new ZodPipe(PutHoursSchema)) body: z.infer<typeof PutHoursSchema>) {
    return this.hours.save(pharmacy.id, body.periods);
  }
}
