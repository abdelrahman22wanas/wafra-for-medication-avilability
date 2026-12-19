import { BadRequestException, Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
// M1 deliverables (day 2). Adjust the import path to M1's actual file.
import { CurrentUser, Roles, type SessionUser } from '../account/auth';
import { StatusUpdater } from './status-updater';
import { UndoManager } from './undo-manager';
import { SyncProcessor } from './sync-processor';
import { AuditLogger } from './audit-logger';
import { ItemLookup } from './item-lookup';
import { ConfirmationFeed } from './confirmation-feed';
import { SetStatusSchema, SyncSchema, parseOrThrow } from './stock.schemas';

function pharmacyOf(user: SessionUser): string {
  if (!user.pharmacyId) throw new BadRequestException('No pharmacy linked to this account');
  return user.pharmacyId; // always from the session, never from the client (rule 14)
}

@ApiTags('stock')
@Controller('stock')
@Roles('PHARMACIST')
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
  items(@CurrentUser() u: SessionUser, @Query('q') q = '') {
    return this.lookup.search(pharmacyOf(u), q);
  }

  @Get('recent')
  recent(@CurrentUser() u: SessionUser) {
    return this.feed.recent(pharmacyOf(u));
  }

  @Get('audit')
  auditLog(@CurrentUser() u: SessionUser) {
    return this.audit.list(pharmacyOf(u));
  }

  @Put(':productId')
  setStatus(@CurrentUser() u: SessionUser, @Param('productId') productId: string, @Body() body: unknown) {
    const { status } = parseOrThrow(SetStatusSchema, body);
    return this.updater.setStatus(pharmacyOf(u), u.id, productId, status);
  }

  @Post(':productId/confirm')
  confirm(@CurrentUser() u: SessionUser, @Param('productId') productId: string) {
    return this.updater.confirm(pharmacyOf(u), u.id, productId);
  }

  @Post('undo/:updateId')
  undo(@CurrentUser() u: SessionUser, @Param('updateId') updateId: string) {
    return this.undoManager.undo(pharmacyOf(u), u.id, updateId);
  }

  @Post('sync')
  syncQueue(@CurrentUser() u: SessionUser, @Body() body: unknown) {
    const { updates } = parseOrThrow(SyncSchema, body);
    return this.sync.sync(pharmacyOf(u), u.id, updates);
  }
}
