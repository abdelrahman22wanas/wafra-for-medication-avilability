import { Injectable } from '@nestjs/common';
import { ProductRepository } from './product.repository.js';

/** QualityReporter from PM2 S4: how complete the catalogue is. A medicine is complete with a strength, a form and an ingredient. */
@Injectable()
export class QualityReporter {
  constructor(private readonly products: ProductRepository) {}

  report() {
    return this.products.countGaps();
  }
}
