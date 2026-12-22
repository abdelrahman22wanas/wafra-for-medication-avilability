import { Module } from '@nestjs/common';
import { BarcodeResolver } from './barcode-resolver.js';
import { CatalogueCommon } from './common-medicines.provider.js';
import { HistoryManager } from './history-manager.js';
import { SearchController } from './search.controller.js';
import { SearchEngine } from './search-engine.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SEARCH_DB, SearchRepository } from './search.repository.js';
import { SuggestionEngine } from './suggestion-engine.js';

// CATALOGUE_READER comes from CatalogueModule; STOCK_READER is still a stand-in, see stubs/.
@Module({
  controllers: [SearchController],
  providers: [SearchEngine, SuggestionEngine, BarcodeResolver, HistoryManager, SearchRepository, CatalogueCommon, { provide: SEARCH_DB, useExisting: PrismaService }],
  exports: [SearchEngine],
})
export class SearchModule {}
