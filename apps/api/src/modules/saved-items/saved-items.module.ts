import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { SavedItemManager } from './saved-item.manager.js';
import { SavedItemController } from './saved-items.controller.js';
import { SavedRepository } from './saved.repository.js';

@Module({ imports: [StockModule, VerificationModule], controllers: [SavedItemController], providers: [SavedItemManager, SavedRepository] })
export class SavedItemsModule {}
