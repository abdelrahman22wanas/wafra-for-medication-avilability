import { Global, Module } from '@nestjs/common';
import { CATALOGUE_READER, STOCK_READER, type CatalogueReader, type MedicineSummary, type StockReader } from '@wafra/shared';
import { config } from '../../../common/config.js';

/** Sample data for development and tests. Remove when M3 (CatalogueService) and M5 (StockService) are merged. */
const sample: MedicineSummary[] = [
  { id: 'p1', nameAr: 'بنادول', nameEn: 'Panadol', strength: '500 mg', form: 'Tablet', packSize: '24', activeIngredients: ['paracetamol'], prescriptionRequired: false },
  { id: 'p2', nameAr: 'بنادول اكسترا', nameEn: 'Panadol Extra', strength: '500/65 mg', form: 'Tablet', packSize: '24', activeIngredients: ['paracetamol', 'caffeine'], prescriptionRequired: false },
];
const norm = (s: string) => s.toLowerCase();
const catalogueStub: CatalogueReader = {
  queryIndex: async (q, n) => sample.filter((m) => [m.nameAr, m.nameEn, ...m.activeIngredients].some((x) => norm(x).includes(q) || (q === 'بنادول' && x === m.nameAr))).slice(0, n),
  getProduct: async (id) => { const m = sample.find((s) => s.id === id); return m ? { ...m, barcode: null, priceAmountPiastres: 4500 } : null; },
  findByBarcode: async () => null,
  listCommon: async (n) => sample.slice(0, n),
};
const stockStub: StockReader = {
  getSummary: async () => ({ inStockCount: 0, needsCheckCount: 0 }),
  hasOpenPharmacyInStock: async () => false,
};

const emptyCatalogue: CatalogueReader = {
  queryIndex: async () => [],
  getProduct: async () => null,
  findByBarcode: async () => null,
  listCommon: async () => [],
};

@Global()
@Module({
  providers: [
    // Made-up medicines must never reach real patients: production answers "nothing found" instead.
    { provide: CATALOGUE_READER, useFactory: () => (config.isProduction ? emptyCatalogue : catalogueStub) },
    { provide: STOCK_READER, useValue: stockStub },
  ],
  exports: [CATALOGUE_READER, STOCK_READER],
})
export class StubsModule {}
