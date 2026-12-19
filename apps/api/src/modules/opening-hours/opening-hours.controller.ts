import { BadRequestException, Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentUser, Roles, type SessionUser } from '../account/auth';
import { HoursManager } from './hours.manager';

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
export class OpeningHoursController {
  constructor(private readonly hours: HoursManager) {}

  @Get()
  get(@CurrentUser() u: SessionUser) {
    return this.hours.get(this.pid(u));
  }

  @Put()
  put(@CurrentUser() u: SessionUser, @Body() body: unknown) {
    const r = PutHoursSchema.safeParse(body);
    if (!r.success) throw new BadRequestException(r.error.issues.map((i) => i.message));
    return this.hours.save(this.pid(u), r.data.periods);
  }

  private pid(u: SessionUser) {
    if (!u.pharmacyId) throw new BadRequestException('No pharmacy linked to this account');
    return u.pharmacyId;
  }
}
