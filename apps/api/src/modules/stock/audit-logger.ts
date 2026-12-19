import { Injectable } from '@nestjs/common';
import { StockRepository } from './stock.repository';

@Injectable()
export class AuditLogger {
  constructor(private readonly repo: StockRepository) {}
  list(pharmacyId: string) {
    return this.repo.listAudit(pharmacyId);
  }
}
