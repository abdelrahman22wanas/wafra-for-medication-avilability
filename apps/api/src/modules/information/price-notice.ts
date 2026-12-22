import { Injectable } from '@nestjs/common';

@Injectable()
export class PriceNotice {
  reference(piastres: number | null) {
    return piastres == null ? null : { amountPiastres: piastres, currency: 'EGP' as const };
  }
  /** Key into messages/*.json: the price is a reference only (7.2). */
  notice() { return 'medicine.priceNotice'; }
}
