import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { StockRepository } from './stock.repository.js';
import { canUndo } from './stock.rules.js';

@Injectable()
export class UndoManager {
  constructor(private readonly repo: StockRepository) {}

  /** POST /stock/undo/:updateId : only within 4 seconds (17.2). */
  async undo(pharmacyId: string, userId: string, updateId: string, now = new Date()) {
    const audit = await this.repo.findAudit(updateId);
    if (!audit || audit.pharmacyId !== pharmacyId) throw new NotFoundException('Update not found');
    if (audit.action !== 'UPDATE') throw new ConflictException('Only a status change can be undone');
    if (audit.undone) throw new ConflictException('Already undone');
    if (!canUndo(audit.createdAt, now)) throw new ConflictException('Undo window (4 s) has passed');

    const current = await this.repo.findRecord(pharmacyId, audit.productId);
    if (!current || current.status !== audit.newStatus) {
      throw new ConflictException('Record was changed again');
    }
    await this.repo.revert({
      auditId: audit.id, pharmacyId, productId: audit.productId, userId,
      restoreTo: audit.oldStatus, fromStatus: audit.newStatus, oldConfirmedAt: audit.oldConfirmedAt,
    });
    return { restoredStatus: audit.oldStatus };
  }
}
