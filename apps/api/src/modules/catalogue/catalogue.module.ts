import { Global, Module } from '@nestjs/common';
import { CATALOGUE_READER } from '@wafra/shared';
import { CatalogueService } from './catalogue.service.js';
import { ProductRepository } from './product.repository.js';

@Global()
@Module({
  providers: [ProductRepository, CatalogueService, { provide: CATALOGUE_READER, useExisting: CatalogueService }],
  exports: [CatalogueService, CATALOGUE_READER],
})
export class CatalogueModule {}
