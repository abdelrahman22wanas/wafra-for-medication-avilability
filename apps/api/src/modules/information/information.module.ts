import { Module } from '@nestjs/common';
import { FactsProvider } from './facts-provider.js';
import { InformationController } from './information.controller.js';
import { InformationService } from './information.service.js';
import { PriceNotice } from './price-notice.js';
import { PrescriptionNotice } from './prescription-notice.js';

@Module({
  controllers: [InformationController],
  providers: [InformationService, FactsProvider, PriceNotice, PrescriptionNotice],
  exports: [InformationService],
})
export class InformationModule {}
