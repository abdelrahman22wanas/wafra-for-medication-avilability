import { Module } from '@nestjs/common';
import { SavedItemController } from './saved-items.controller.js';
import { SavedRepository } from './saved.repository.js';
@Module({ controllers: [SavedItemController], providers: [SavedRepository], exports: [SavedRepository] })
export class SavedItemsModule {}
