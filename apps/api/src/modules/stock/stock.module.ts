import { Module } from '@nestjs/common';
import { VerificationModule } from '../verification/verification.module';
import { CatalogueModule } from '../catalogue/catalogue.module';
import { StockController } from './stock.controller';
import { AlertsController } from './alerts.controller';
import { StockRepository } from './stock.repository';
import { StockService } from './stock.service';
import { StatusUpdater } from './status-updater';
import { UndoManager } from './undo-manager';
import { SyncProcessor } from './sync-processor';
import { AuditLogger } from './audit-logger';
import { ItemLookup } from './item-lookup';
import { ConfirmationFeed } from './confirmation-feed';
import { RestockAlertManager } from './restock-alert.manager';
import { PushClient } from './push-client';

// M4 adds AvailabilityAggregator, ConfidenceEvaluator and PharmacyRanker as separate files here.
@Module({
  imports: [VerificationModule, CatalogueModule],
  controllers: [StockController, AlertsController],
  providers: [
    StockRepository, StockService, StatusUpdater, UndoManager, SyncProcessor,
    AuditLogger, ItemLookup, ConfirmationFeed, RestockAlertManager, PushClient,
  ],
  exports: [StockService],
})
export class StockModule {}
