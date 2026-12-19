import { Injectable } from '@nestjs/common';
import { StockRepository } from './stock.repository';

@Injectable()
export class ConfirmationFeed {
  constructor(private readonly repo: StockRepository) {}
  /** GET /stock/recent : recently confirmed items for the two-tap screen. */
  recent(pharmacyId: string) {
    return this.repo.listRecent(pharmacyId, 10);
  }
}
