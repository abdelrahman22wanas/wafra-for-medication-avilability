import { Inject, Injectable } from '@nestjs/common';
import { CATALOGUE_READER, type CatalogueReader, type MedicineSummary, normalizeQuery } from '@wafra/shared';

@Injectable()
export class SuggestionEngine {
  constructor(@Inject(CATALOGUE_READER) private readonly catalogue: CatalogueReader) {}

  /** Max 10 suggestions, each with strength, form and pack size (5.3). */
  async suggest(q: string): Promise<MedicineSummary[]> {
    const normalized = normalizeQuery(q);
    if (normalized.length < 2) return [];
    return this.catalogue.queryIndex(normalized, 10);
  }
}
