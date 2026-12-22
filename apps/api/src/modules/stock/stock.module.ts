import { Module } from '@nestjs/common';
import { VerificationModule } from '../verification/verification.module.js';
import { CATALOGUE_READER } from '@wafra/shared';
import { STOCK_CATALOGUE, stockCatalogue } from './catalogue.port.js';
import { StockController } from './stock.controller.js';
import { AlertsController } from './alerts.controller.js';
import { StockRepository } from './stock.repository.js';
import { StockService } from './stock.service.js';
import { StatusUpdater } from './status-updater.js';
import { UndoManager } from './undo-manager.js';
import { SyncProcessor } from './sync-processor.js';
import { AuditLogger } from './audit-logger.js';
import { ItemLookup } from './item-lookup.js';
import { ConfirmationFeed } from './confirmation-feed.js';
import { RestockAlertManager } from './restock-alert.manager.js';
import { PushClient } from './push-client.js';

// M4 adds AvailabilityAggregator, ConfidenceEvaluator and PharmacyRanker as separate files here.
@Module({
  imports: [VerificationModule],
  controllers: [StockController, AlertsController],
  providers: [
    StockRepository, StockService, StatusUpdater, UndoManager, SyncProcessor,
    AuditLogger, ItemLookup, ConfirmationFeed, RestockAlertManager, PushClient,
    { provide: STOCK_CATALOGUE, useFactory: stockCatalogue, inject: [CATALOGUE_READER] },
  ],
  exports: [StockService],
})
export class StockModule {}
