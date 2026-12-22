import { Global, Module } from '@nestjs/common';
import { CATALOGUE_READER } from '@wafra/shared';
import { CatalogueController } from './catalogue.controller.js';
import { CatalogueService } from './catalogue.service.js';
import { IndexBuilder } from './index-builder.js';
import { OverrideManager } from './override-manager.js';
import { PrescriptionManager } from './prescription-manager.js';
import { ProductRepository } from './product.repository.js';
import { QualityReporter } from './quality-reporter.js';

@Global()
@Module({
  controllers: [CatalogueController],
  providers: [
    ProductRepository, CatalogueService, IndexBuilder, OverrideManager, PrescriptionManager, QualityReporter,
    { provide: CATALOGUE_READER, useExisting: CatalogueService },
  ],
  exports: [CatalogueService, CATALOGUE_READER],
})
export class CatalogueModule {}
