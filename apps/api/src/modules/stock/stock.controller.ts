import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type AuthUser, CurrentUser, Roles } from '../../common/auth.js';
import { ApprovedPharmacyGuard, CurrentPharmacy } from '../verification/approved-pharmacy.guard.js';
import { StatusUpdater } from './status-updater.js';
import { UndoManager } from './undo-manager.js';
import { SyncProcessor } from './sync-processor.js';
import { AuditLogger } from './audit-logger.js';
import { ItemLookup } from './item-lookup.js';
import { ConfirmationFeed } from './confirmation-feed.js';
import { SetStatusSchema, SyncSchema, parseOrThrow } from './stock.schemas.js';

/** Set by ApprovedPharmacyGuard from the session, never from the client (rule 14). */
type OwnPharmacy = { id: string; name: string };

@ApiTags('stock')
@Controller('stock')
@Roles('PHARMACIST')
@UseGuards(ApprovedPharmacyGuard)
export class StockController {
  constructor(
    private readonly updater: StatusUpdater,
    private readonly undoManager: UndoManager,
    private readonly sync: SyncProcessor,
    private readonly audit: AuditLogger,
    private readonly lookup: ItemLookup,
    private readonly feed: ConfirmationFeed,
  ) {}

  @Get('items')
  items(@CurrentPharmacy() pharmacy: OwnPharmacy, @Query('q') q = '') {
    return this.lookup.search(pharmacy.id, q);
  }

  @Get('recent')
  recent(@CurrentPharmacy() pharmacy: OwnPharmacy) {
    return this.feed.recent(pharmacy.id);
  }

  @Get('audit')
  auditLog(@CurrentPharmacy() pharmacy: OwnPharmacy) {
    return this.audit.list(pharmacy.id);
  }

  @Put(':productId')
  setStatus(@CurrentPharmacy() pharmacy: OwnPharmacy, @CurrentUser() u: AuthUser, @Param('productId') productId: string, @Body() body: unknown) {
    const { status } = parseOrThrow(SetStatusSchema, body);
    return this.updater.setStatus(pharmacy.id, u.id, productId, status);
  }

  @Post(':productId/confirm')
  confirm(@CurrentPharmacy() pharmacy: OwnPharmacy, @CurrentUser() u: AuthUser, @Param('productId') productId: string) {
    return this.updater.confirm(pharmacy.id, u.id, productId);
  }

  @Post('undo/:updateId')
  undo(@CurrentPharmacy() pharmacy: OwnPharmacy, @CurrentUser() u: AuthUser, @Param('updateId') updateId: string) {
    return this.undoManager.undo(pharmacy.id, u.id, updateId);
  }

  @Post('sync')
  syncQueue(@CurrentPharmacy() pharmacy: OwnPharmacy, @CurrentUser() u: AuthUser, @Body() body: unknown) {
    const { updates } = parseOrThrow(SyncSchema, body);
    return this.sync.sync(pharmacy.id, u.id, updates);
  }
}
