import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CATALOGUE_READER, type CatalogueReader, type MedicineDetails } from '@wafra/shared';
import { FactsProvider } from './facts-provider.js';
import { PriceNotice } from './price-notice.js';
import { PrescriptionNotice } from './prescription-notice.js';

@Injectable()
export class InformationService {
  constructor(
    @Inject(CATALOGUE_READER) private readonly catalogue: CatalogueReader,
    private readonly facts: FactsProvider,
    private readonly price: PriceNotice,
    private readonly rx: PrescriptionNotice,
  ) {}

  async getDetails(id: string): Promise<MedicineDetails> {
    const product = await this.catalogue.getProduct(id);
    if (!product) throw new NotFoundException('Medicine not found');
    return {
      ...this.facts.build(product),
      referencePrice: this.price.reference(product.priceAmountPiastres),
      priceNotice: this.price.notice(),
      prescriptionNotice: this.rx.notice(product.prescriptionRequired),
    };
  }
}
