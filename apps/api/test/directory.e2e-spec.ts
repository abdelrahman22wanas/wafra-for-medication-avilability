import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

// Runs against a real, migrated and seeded database, like app.e2e-spec.ts.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);
process.env.DEV_AUTH = 'true';

const run = process.env.DATABASE_URL ? describe : describe.skip;

run('S3, S4 and S7 with the real data (e2e)', () => {
  let app: INestApplication<App>;
  let db: import('../src/prisma/prisma.service.js').PrismaService;
  const as = (user: string) => ({ 'x-dev-user': user });
  const http = () => request(app.getHttpServer());
  const admin = as('seed-admin');
  const patient = as('seed-patient-1');
  const upload = (csv: string | Buffer, name = 'list.csv') => http().post('/api/admin/catalogue/import').set(admin).attach('file', Buffer.from(csv), name);
  const clean = async () => {
    await db.product.deleteMany({ where: { id: { startsWith: 'csv-' } } });
    await db.equivalenceOverride.deleteMany();
    await db.importRun.deleteMany();
  };

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    db = app.get(PrismaService);
    await clean();
  });
  afterAll(async () => {
    await clean();
    await app?.close();
  });

  it('keeps the admin pages for admins', async () => {
    for (const path of ['admin/directory', 'admin/catalogue', 'admin/catalogue/quality', 'admin/catalogue/imports', 'admin/equivalences/recent', 'admin/equivalences?productId=x']) {
      await http().get(`/api/${path}`).expect(401);
      await http().get(`/api/${path}`).set(patient).expect(403);
      await http().get(`/api/${path}`).set(as('seed-pharmacist-01')).expect(403);
    }
    await http().post('/api/admin/directory/seed-pharmacy-01/suspend').set(patient).send({ reason: 'not allowed' }).expect(403);
    await http().post('/api/admin/equivalences/confirm').set(patient).send({ productId: 'a', targetProductId: 'b' }).expect(403);
    await http().post('/api/admin/catalogue/import').set(patient).expect(403);
  });

  describe('directory', () => {
    it('suspends with a reason, hides the pharmacy from patients, and brings it back', async () => {
      const id = 'seed-pharmacy-02';
      const seen = async () => (await http().get('/api/directory/wafra').set(patient).expect(200)).body.some((p: { id: string }) => p.id === id);
      expect(await seen()).toBe(true);
      await http().post(`/api/admin/directory/${id}/suspend`).set(admin).send({}).expect(400);
      await http().post(`/api/admin/directory/${id}/suspend`).set(admin).send({ reason: 'License under review' }).expect(200);
      expect(await seen()).toBe(false);
      await http().get(`/api/pharmacies/${id}`).set(patient).expect(404);
      await http().post(`/api/admin/directory/${id}/suspend`).set(admin).send({ reason: 'License under review' }).expect(409);

      const { body, text } = await http().get('/api/admin/directory?status=SUSPENDED').set(admin).expect(200);
      expect(body.find((p: { id: string }) => p.id === id).decisions[0]).toMatchObject({ decision: 'SUSPENDED', reason: 'License under review' });
      expect(text).not.toContain('licenseFile');

      await http().post(`/api/admin/directory/${id}/reactivate`).set(admin).expect(200);
      await http().post(`/api/admin/directory/${id}/reactivate`).set(admin).expect(409);
      expect(await seen()).toBe(true);
      await http().post('/api/admin/directory/missing/reactivate').set(admin).expect(404);
    });

    it('corrects details, but never the status, owner or license', async () => {
      const url = '/api/admin/directory/seed-pharmacy-02';
      const { address } = await db.pharmacy.findUniqueOrThrow({ where: { id: 'seed-pharmacy-02' } });
      await http().patch(url).set(admin).send({ address: '12 Corrected Street' }).expect(200);
      await http().patch(url).set(admin).send({ status: 'REJECTED' }).expect(400);
      await http().patch(url).set(admin).send({ licenseNumber: 'X-1234' }).expect(400);
      await http().patch(url).set(admin).send({ latitude: 28.9 }).expect(400);
      await http().patch(url).set(admin).send({}).expect(400);
      await http().patch(url).set(admin).send({ address }).expect(200);
    });

    it('lists every licensed pharmacy of Matrouh, by area and in Arabic', async () => {
      const list = async (query = '') => (await http().get(`/api/directory/listed${query}`).set(patient).expect(200)).body;
      const all = await list();
      expect(all.total).toBe(464);
      expect(all.areas.reduce((n: number, a: { count: number }) => n + a.count, 0)).toBe(464);

      const ids = new Set<string>();
      for (let page = 1; page <= all.pages; page++) for (const p of (await list(`?page=${page}`)).pharmacies) ids.add(p.id);
      expect(ids.size).toBe(464);

      const alamein = await list('?area=EL_ALAMEIN');
      expect(alamein.total).toBe(all.areas.find((a: { area: string }) => a.area === 'EL_ALAMEIN').count);
      expect((await list(`?area=EL_ALAMEIN&q=${encodeURIComponent('مارينا')}`)).total).toBeGreaterThan(0);
      expect((await list('?area=NONE')).total).toBe(all.areas.find((a: { area: string | null }) => a.area === null).count);
      expect((await list('?q=zzzzzz')).pharmacies).toEqual([]);
      await http().get('/api/directory/listed').expect(401);
      await http().get('/api/directory/listed?page=0').set(patient).expect(400);
    });
  });

  it('shows one pharmacy with its hours and stock, without its owner', async () => {
    const { body, text } = await http().get('/api/pharmacies/seed-pharmacy-01').set(patient).expect(200);
    expect(body).toMatchObject({ id: 'seed-pharmacy-01', name: 'El Shifa Pharmacy', isOpenNow: expect.any(Boolean) });
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.items[0].product.tradeName).toBeTruthy();
    for (const secret of ['ownerId', 'license', 'updatedBy']) expect(text).not.toContain(secret);
    await http().get('/api/pharmacies/missing').set(patient).expect(404);
  });

  it('puts fresh stock first, then unconfirmed stock, then pharmacies that ran out', async () => {
    const { body } = await http().get('/api/reports/records?productId=egd-24475').set(patient).expect(200);
    const order = body.map((r: { status: string; freshness: string }) => (r.status === 'OUT' ? 2 : r.freshness === 'FRESH' ? 0 : 1));
    expect(order).toEqual([...order].sort((a: number, b: number) => a - b));
    expect(body[0]).toMatchObject({ isOpenNow: expect.any(Boolean), freshness: expect.stringMatching(/FRESH|UNCONFIRMED/), latitude: expect.any(Number) });
  });

  describe('catalogue', () => {
    it('imports a file, explains what it left out, and changes nothing the second time', async () => {
      const csv = [
        'name,trade_name_ar,active_ingredients,price,barcode,requires_prescription',
        'Wafratest One 500 mg 20 Tabs,وفرا تيست,paracetamol,25.5,6299999000017,no',
        'Wafratest Two,,,,,',
        'wafratest one  500 MG 20 tabs,,,30,,',
        ',,,,6299999000024,',
        'Wafratest Three 5 mg 10 Tabs,,,,6.22E+12,',
        'Wafratest Four 5 mg 10 Tabs,,,,6299999000017,',
      ].join('\n');
      const { body } = await upload(csv, 'أدوية.csv').expect(200);
      expect(body).toMatchObject({ totalRows: 6, created: 2, updated: 0, skipped: 4, flagged: 1 });
      expect(body.problems.map((p: { rowNumber: number; problem: string }) => [p.rowNumber, p.problem])).toEqual([
        [3, 'INCOMPLETE'], [4, 'REPEATED'], [5, 'NO_NAME'], [6, 'BAD_BARCODE'], [7, 'BARCODE_TAKEN'],
      ]);
      expect((await upload(csv).expect(200)).body).toMatchObject({ created: 0, updated: 0, unchanged: 2 });

      const found = await http().get(`/api/admin/catalogue?q=${encodeURIComponent('وفرا تيست')}`).set(admin).expect(200);
      expect(found.body.medicines[0]).toMatchObject({ strength: '500 mg', form: 'TABLET', packSize: '20', price: 25.5, prescriptionRequired: false, activeIngredients: ['paracetamol'] });
      expect((await http().get('/api/search?q=wafratest%20one').set({ ...patient, 'x-device-id': 'directory-test-device' }).expect(200)).body.count).toBeGreaterThan(0);
      expect((await http().get('/api/admin/catalogue/imports').set(admin).expect(200)).body[1]).toMatchObject({ fileName: 'أدوية.csv', created: 2 });
    });

    it('updates a price without clearing or renaming anything', async () => {
      const before = await db.product.findUniqueOrThrow({ where: { id: 'egd-24475' }, include: { ingredients: true } });
      const name = before.tradeName.toUpperCase();
      const { body } = await upload(`name,price\n${name},1`).expect(200);
      expect(body).toMatchObject({ created: 0, updated: 1 });
      const after = await db.product.findUniqueOrThrow({ where: { id: 'egd-24475' }, include: { ingredients: true } });
      expect({ ...after, price: before.price, updatedAt: before.updatedAt }).toEqual(before);
      expect(Number(after.price)).toBe(1);
      const [change] = (await http().get('/api/admin/catalogue/egd-24475/changes').set(admin).expect(200)).body;
      expect(change).toMatchObject({ action: 'IMPORT_UPDATED', before: { price: Number(before.price) }, after: { price: 1 } });
      await db.product.update({ where: { id: 'egd-24475' }, data: { price: before.price } });
    });

    it('refuses files it cannot read', async () => {
      await http().post('/api/admin/catalogue/import').set(admin).expect(400);
      expect((await upload('a,b\n1,2').expect(400)).body.code).toBe('BAD_CSV');
      expect((await upload(Buffer.from([0x6e, 0xd3, 0xe1, 0x0a])).expect(400)).body.code).toBe('NOT_UTF8');
      await upload(Buffer.alloc(3 * 1024 * 1024, 'a')).expect(413);
    });

    it('sets the prescription rule and keeps who changed it', async () => {
      const url = '/api/admin/catalogue/egd-24475';
      await http().put(`${url}/prescription`).set(admin).send({ requiresPrescription: false }).expect(200);
      expect((await http().get(`${url}/changes`).set(admin).expect(200)).body[0]).toMatchObject({ action: 'PRESCRIPTION', after: { requiresPrescription: false } });
      await http().put(`${url}/prescription`).set(admin).send({ requiresPrescription: null }).expect(200);
      await http().put(`${url}/prescription`).set(admin).send({ requiresPrescription: 'yes' }).expect(400);
      await http().put('/api/admin/catalogue/missing/prescription').set(admin).send({ requiresPrescription: true }).expect(404);
    });

    it('counts gaps, and the filter agrees with the count', async () => {
      const { body } = await http().get('/api/admin/catalogue/quality').set(admin).expect(200);
      expect(body.total).toBeGreaterThan(27_000);
      for (const missing of ['strength', 'form', 'ingredients', 'prescription']) {
        expect((await http().get(`/api/admin/catalogue?missing=${missing}`).set(admin).expect(200)).body.total).toBe(body[missing]);
      }
    });
  });

  it('offers alternatives, and follows what an admin confirms or excludes, in both directions', async () => {
    const byName = async (text: string) => (await db.product.findFirstOrThrow({ where: { tradeName: { startsWith: text } } })).id;
    const list = async (id: string) => (await http().get(`/api/medicines/${id}/alternatives`).set(patient).expect(200)).body;
    const ids = async (id: string) => (await list(id)).alternatives.map((a: { id: string }) => a.id) as string[];
    const xr = await byName('Glucophage Xr 500');
    const plain = (await db.product.findFirstOrThrow({ where: { tradeName: { startsWith: 'Glucophage 500' } } })).id;
    expect(await ids(plain)).not.toContain(xr);

    const review = (await http().get(`/api/admin/equivalences?productId=${plain}`).set(admin).expect(200)).body;
    expect(review.others.find((o: { medicine: { id: string } }) => o.medicine.id === xr)).toMatchObject({ difference: 'RELEASE', decision: null });

    const decide = (action: string, productId: string, targetProductId: string) => http().post(`/api/admin/equivalences/${action}`).set(admin).send({ productId, targetProductId, reason: 'test' });
    await decide('confirm', plain, xr).expect(200);
    expect(await ids(plain)).toContain(xr);
    expect(await ids(xr)).toContain(plain);
    await decide('exclude', xr, plain).expect(200); // the other way round changes the same decision
    expect(await db.equivalenceOverride.count()).toBe(1);
    expect(await ids(plain)).not.toContain(xr);
    expect((await http().get('/api/admin/equivalences/recent').set(admin).expect(200)).body).toHaveLength(1);

    expect((await decide('confirm', plain, 'egd-24475').expect(409)).body.code).toBe('DIFFERENT_INGREDIENTS');
    await decide('confirm', plain, plain).expect(400);
    await decide('confirm', plain, 'missing').expect(404);
    await http().get('/api/medicines/missing/alternatives').set(patient).expect(404);
  });
});
