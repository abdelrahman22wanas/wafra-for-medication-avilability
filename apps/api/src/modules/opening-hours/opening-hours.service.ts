import { Injectable } from '@nestjs/common';
import { HoursManager } from './hours.manager.js';

/** Exported interface of S11 for M2, M4 and M5. */
@Injectable()
export class OpeningHoursService {
  constructor(private readonly hours: HoursManager) {}
  list(pharmacyId: string) {
    return this.hours.get(pharmacyId);
  }
  isOpenNow(pharmacyId: string, at?: Date) {
    return this.hours.isOpenNow(pharmacyId, at);
  }
  listOpenNow(at?: Date) {
    return this.hours.listOpenNow(at);
  }
}
