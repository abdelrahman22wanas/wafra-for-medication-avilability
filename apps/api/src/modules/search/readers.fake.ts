import { Global, Module } from '@nestjs/common';
import { CATALOGUE_READER, STOCK_READER, type CatalogueReader, type MedicineSummary, type StockReader } from '@wafra/shared';

/** One medicine, for tests that run without a database. */
const panadol: MedicineSummary = {
  id: 'p1', nameAr: 'بنادول', nameEn: 'Panadol', strength: '500 mg', form: 'TABLET', packSize: '24',
  activeIngredients: ['paracetamol'], prescriptionRequired: null,
};
const catalogue: CatalogueReader = {
  queryIndex: async (q) => (q === panadol.nameAr ? [panadol] : []),
  getProduct: async (id) => (id === panadol.id ? { ...panadol, barcode: null, manufacturer: null, uses: ['PAIN_FEVER'], priceAmountPiastres: 4500 } : null),
  findByBarcode: async () => null,
  listCommon: async () => [panadol],
};

const stock: StockReader = { countPharmaciesInStock: async () => new Map([[panadol.id, { inStockCount: 2, needsCheckCount: 1 }]]) };

@Global()
@Module({
  providers: [{ provide: CATALOGUE_READER, useValue: catalogue }, { provide: STOCK_READER, useValue: stock }],
  exports: [CATALOGUE_READER, STOCK_READER],
})
export class FakeReadersModule {}
