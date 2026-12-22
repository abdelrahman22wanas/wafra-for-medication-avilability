import { Injectable } from '@nestjs/common';
import { HoursManager } from './hours.manager.js';

/** Exported interface of S11 for M2 and M4. */
@Injectable()
export class OpeningHoursService {
  constructor(private readonly hours: HoursManager) {}
  isOpenNow(pharmacyId: string, at?: Date) {
    return this.hours.isOpenNow(pharmacyId, at);
  }
}
