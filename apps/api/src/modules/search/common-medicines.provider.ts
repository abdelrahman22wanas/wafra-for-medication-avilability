import { Inject, Injectable } from '@nestjs/common';
import { CATALOGUE_READER, type CatalogueReader } from '@wafra/shared';

@Injectable()
export class CatalogueCommon {
  constructor(@Inject(CATALOGUE_READER) private readonly catalogue: CatalogueReader) {}
  list() { return this.catalogue.listCommon(8); }
}
