import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';

// Runs against a real, migrated and seeded database, like app.e2e-spec.ts.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const run = process.env.DATABASE_URL ? describe : describe.skip;

run('S5 search filters (e2e)', () => {
  let app: INestApplication;
  let engine: import('../src/modules/search/search-engine.js').SearchEngine;
  let db: import('../src/prisma/prisma.service.js').PrismaService;
  let hours: import('../src/modules/opening-hours/opening-hours.service.js').OpeningHoursService;
  const NOT_APPROVED = { pharmacyId: '', productId: 'egd-1126' }; // Augmentin 1 gm

  const search = async (q: string, filters = {}) => {
    const results = await engine.search({ q, ...filters });
    return results.map((r) => [r.id, r.availability.inStockCount] as const);
  };
  const inStock = async (pharmacyIds?: string[]) => {
    const rows = await db.stockRecord.findMany({ where: { status: 'IN_STOCK', pharmacy: { status: 'APPROVED' }, pharmacyId: { in: pharmacyIds } } });
    return (id: string) => rows.filter((r) => r.productId === id).length;
  };

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module.js');
    const { SearchEngine } = await import('../src/modules/search/search-engine.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const { OpeningHoursService } = await import('../src/modules/opening-hours/opening-hours.service.js');
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    await app.init();
    engine = app.get(SearchEngine, { strict: false });
    db = app.get(PrismaService);
    hours = app.get(OpeningHoursService, { strict: false });
    NOT_APPROVED.pharmacyId = (await db.pharmacy.findFirstOrThrow({ where: { status: 'PENDING' } })).id;
    await db.stockRecord.create({ data: { ...NOT_APPROVED, status: 'IN_STOCK', updatedById: 'e2e' } });
  });
  afterAll(async () => {
    await db?.stockRecord.deleteMany({ where: { ...NOT_APPROVED, updatedById: 'e2e' } });
    await app?.close();
  });

  it('finds medicines in stock that are not among the first 20 names', async () => {
    const count = await inStock();
    const all = (await search('tab')).map(([id]) => id);
    const found = await search('tab', { inStock: true });
    expect(found.length).toBeGreaterThan(1);
    expect(found.some(([id]) => !all.includes(id))).toBe(true);
    for (const [id, n] of found) expect([id, n]).toEqual([id, count(id)]);
  });

  it('"open now" counts only pharmacies that are open', async () => {
    const [{ pharmacyId }] = await db.stockRecord.findMany({ where: { productId: 'egd-1767', status: 'IN_STOCK', pharmacy: { status: 'APPROVED' } } });
    const open = vi.spyOn(hours, 'listOpenNow').mockResolvedValue([pharmacyId]);
    expect(await search('brufen 400', { openNow: true })).toEqual([['egd-1767', 1]]);
    open.mockResolvedValue([]);
    expect(await search('brufen', { openNow: true })).toEqual([]);
    open.mockRestore();
  });

  it('ignores pharmacies that are not approved', async () => {
    expect(await search('augmentin 1 gm 14', { inStock: true })).toEqual([]);
    expect((await search('augmentin 1 gm 14')).find(([id]) => id === 'egd-1126')).toEqual(['egd-1126', 0]);
  });
});
