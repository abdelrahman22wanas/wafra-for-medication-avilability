import { Injectable, Logger } from '@nestjs/common';
import { StockRepository } from './stock.repository.js';

/** PM2 PushClient. Pushes are saved as in-app notifications (bell icon); Web Push is a stretch goal. */
export interface PushSender {
  send(p: { userId: string; productId: string; pharmacyId: string; message: string }): Promise<void>;
}

@Injectable()
export class PushClient implements PushSender {
  private readonly log = new Logger(PushClient.name);
  constructor(private readonly repo: StockRepository) {}

  async send(p: { userId: string; productId: string; pharmacyId: string; message: string }) {
    await this.repo.createNotification(p);
    this.log.log(`notification saved for user ${p.userId}`);
  }
}
