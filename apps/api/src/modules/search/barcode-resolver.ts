import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { CATALOGUE_READER, type CatalogueReader, type MedicineSummary } from '@wafra/shared';
import { SearchRepository } from './search.repository.js';

export type BarcodeResult =
  | { status: 'FOUND'; medicine: MedicineSummary }
  | { status: 'UNKNOWN'; code: string }; // never guesses (6.2)

@Injectable()
export class BarcodeResolver {
  constructor(
    @Inject(CATALOGUE_READER) private readonly catalogue: CatalogueReader,
    private readonly repo: SearchRepository,
  ) {}

  async resolve(code: string): Promise<BarcodeResult> {
    const direct = await this.catalogue.findByBarcode(code);
    if (direct) return { status: 'FOUND', medicine: direct };

    const link = await this.repo.findBarcodeLink(code);
    if (link) {
      const linked = await this.catalogue.getProduct(link.productId);
      if (linked) return { status: 'FOUND', medicine: linked };
    }
    return { status: 'UNKNOWN', code };
  }

  /** Links an unknown barcode to a medicine chosen by the user (6.3). */
  async link(code: string, productId: string, deviceId: string) {
    if ((await this.resolve(code)).status === 'FOUND') {
      throw new ConflictException('This barcode is already linked to a medicine.');
    }
    const product = await this.catalogue.getProduct(productId);
    if (!product) throw new ConflictException('Medicine not found.');
    return this.repo.createBarcodeLink(code, productId, deviceId);
  }
}
