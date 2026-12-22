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

  it('gives the facts, and does not claim to know about prescriptions', async () => {
    expect(await catalogue.getProduct('egd-24480')).toMatchObject({
      nameEn: 'Panadol Extra 24 F.C. Tab', form: 'TABLET', packSize: '24', priceAmountPiastres: 5800, prescriptionRequired: null,
    });
    expect(await catalogue.getProduct('egd-0')).toBeNull();
    expect((await catalogue.findByBarcode('6222010610640'))?.id).toBe('egd-24480');
    expect(await catalogue.findByBarcode('5000456055383')).toBeNull(); // on two packs of Nexium
    expect(await catalogue.listCommon(8)).toHaveLength(8);
  });
});
