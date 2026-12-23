import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { MedicineSummary } from '@wafra/shared';

// Runs against a real, migrated and seeded database, like app.e2e-spec.ts.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const run = process.env.DATABASE_URL ? describe : describe.skip;

run('S4 catalogue (e2e)', () => {
  let app: INestApplication;
  let catalogue: import('../src/modules/catalogue/catalogue.service.js').CatalogueService;
  const names = (list: MedicineSummary[]) => list.map((m) => m.nameEn);

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module.js');
    const { CatalogueService } = await import('../src/modules/catalogue/catalogue.service.js');
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    await app.init();
    catalogue = app.get(CatalogueService);
  });
  afterAll(async () => {
    await app?.close();
  });

  it.each(['panadol', 'PANADOL', 'بنادول', 'بانادول'])('finds Panadol first for "%s"', async (q) => {
    const found = names(await catalogue.queryIndex(q, 10));
    expect(found.length).toBeGreaterThan(5);
    for (const name of found) expect(name).toMatch(/^Panadol/);
  });

  it('matches words in any order, doses with or without a space, and ingredients', async () => {
    expect(names(await catalogue.queryIndex('augmentin 1gm', 5))).toContain('Augmentin 1 gm 14 F.C. Tabs');
    expect(names(await catalogue.queryIndex('400 mg brufen', 5))).toContain('Brufen 400mg 30 Tab');
    expect((await catalogue.queryIndex('nifuroxazide', 20)).some((m) => m.nameEn.startsWith('Antinal'))).toBe(true);
  });

  it('treats % and _ as text, and finds nothing for nonsense', async () => {
    expect(await catalogue.queryIndex('%', 5)).not.toHaveLength(0);
    for (const m of await catalogue.queryIndex('0.1%', 20)) expect(`${m.nameEn} ${m.nameAr}`).toContain('0.1%');
    expect(await catalogue.queryIndex('zzqqxx', 5)).toEqual([]);
  });

  it('imports the manufacturer, keeps it and the uses when a later file has none, and lists medicines without a price', async () => {
    const { IndexBuilder } = await import('../src/modules/catalogue/index-builder.js');
    const { DatasetImporter } = await import('../src/modules/catalogue/dataset-importer.js');
    const { QualityReporter } = await import('../src/modules/catalogue/quality-reporter.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const db = app.get(PrismaService);
    const name = `E2e Manufacturer ${Date.now()} 5 mg 10 Tablets`;
    const load = (csv: string) => app.get(IndexBuilder).save(new DatasetImporter().importCsv(csv), 'e2e.csv', 'seed-admin');
    const find = async () => (await catalogue.listForAdmin({ q: name, missing: 'price', page: 1 })).medicines;
    const before = await app.get(QualityReporter).report();
    const runs: string[] = [];
    try {
      const first = await load(`name,manufacturer\n${name},Maker One`);
      runs.push(first.id);
      expect(first).toMatchObject({ totalRows: 1, created: 1 });
      expect(await find()).toMatchObject([{ nameEn: name, manufacturer: 'Maker One', price: null }]);
      expect((await app.get(QualityReporter).report()).price).toBe(before.price + 1);
      await db.product.updateMany({ where: { tradeName: name }, data: { uses: ['COUGH'] } });
      const second = await load(`name,price\n${name},12`);
      runs.push(second.id);
      expect(second.updated).toBe(1);
      expect(await find()).toEqual([]); // it has a price now
      const [saved] = await catalogue.queryIndex(name, 1);
      expect(await catalogue.getProduct(saved.id)).toMatchObject({ manufacturer: 'Maker One', priceAmountPiastres: 1200, uses: ['COUGH'] });
    } finally {
      await db.product.deleteMany({ where: { tradeName: name } });
      await db.importRun.deleteMany({ where: { id: { in: runs } } });
    }
  });

  it('gives the facts, and does not claim to know about prescriptions', async () => {
    expect(await catalogue.getProduct('egd-24480')).toMatchObject({
      nameEn: 'Panadol Extra 24 F.C. Tab', form: 'TABLET', packSize: '24', priceAmountPiastres: 5800, manufacturer: 'Alexandria / Glaxo Smithkline', prescriptionRequired: null, uses: ['PAIN_FEVER'],
    });
    expect(await catalogue.getProduct('egd-0')).toBeNull();
    expect((await catalogue.findByBarcode('6222010610640'))?.id).toBe('egd-24480');
    expect(await catalogue.findByBarcode('5000456055383')).toBeNull(); // on two packs of Nexium
    expect(await catalogue.listCommon(8)).toHaveLength(8);
  });
});
