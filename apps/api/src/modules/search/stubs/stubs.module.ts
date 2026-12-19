import { Global, Module } from '@nestjs/common';
import { SEARCH_DB } from '../search.repository.js';
import { CATALOGUE_READER, STOCK_READER, CatalogueReader, StockReader, MedicineSummary } from '@wafra/shared';

/** DEV ONLY: remove when M3 (CatalogueService) and M5 (StockService) are merged. */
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

const recent = new Map<string, any>();
const links = new Map<string, any>();
const dbStub = {
  recentSearch: {
    upsert: async ({ where, create }: any) => { const k = `${where.deviceId_query.deviceId}|${where.deviceId_query.query}`; const row = { id: k, ...(recent.get(k) ?? create), createdAt: new Date() }; recent.set(k, row); return row; },
    findMany: async ({ where, skip = 0, take }: any) => [...recent.values()].filter((r) => r.deviceId === where.deviceId).sort((a, b) => +b.createdAt - +a.createdAt).slice(skip, take ? skip + take : undefined),
    deleteMany: async ({ where }: any) => { for (const [k, r] of recent) if ((!where.deviceId || r.deviceId === where.deviceId) && (!where.id || (where.id.in ? where.id.in.includes(r.id) : where.id === r.id))) recent.delete(k); },
  },
  barcodeLink: {
    findUnique: async ({ where }: any) => links.get(where.barcode) ?? null,
    create: async ({ data }: any) => { links.set(data.barcode, data); return data; },
  },
};

@Global()
@Module({
  providers: [
    { provide: CATALOGUE_READER, useValue: catalogueStub },
    { provide: STOCK_READER, useValue: stockStub },
    { provide: SEARCH_DB, useValue: dbStub },
  ],
  exports: [CATALOGUE_READER, STOCK_READER, SEARCH_DB],
})
export class StubsModule {}
