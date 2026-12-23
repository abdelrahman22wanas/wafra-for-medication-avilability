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

run('S9 + S10 + S12 flow (e2e)', () => {
  let app: INestApplication<App>;
  const as = (user: string) => ({ 'x-dev-user': user });
  const http = () => request(app.getHttpServer());
  const deviceId = `e2e-device-${Date.now()}`;
  const pharmacist = as('seed-pharmacist-12');
  const patient = as('seed-patient-1');
  const records = async () => (await http().get('/api/reports/records?productId=egd-24475').set(patient).expect(200)).body as { stockRecordId: string; pharmacyId: string; status: string; needsCheck: boolean }[];
  const own = async () => (await records()).find((r) => r.pharmacyId === 'seed-pharmacy-12')!;

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module.js');
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('flags the record without changing its status, and clears the flag when the pharmacist answers', async () => {
    await http().put('/api/stock/egd-24475').set(pharmacist).send({ status: 'IN_STOCK' }).expect(200);
    const { stockRecordId } = await own();
    const send = (data: object, device = deviceId) => http().post('/api/reports').set(patient).set('x-device-id', device).send(data);
    const { body: saved } = await send({ stockRecordId, reason: 'NOT_THERE', note: 'Shelf was empty' }).expect(201);
    await send({ stockRecordId, reason: 'CLOSED' }).expect(409);
    await send({ stockRecordId: 'made-up', reason: 'CLOSED' }).expect(404);
    await send({ stockRecordId, reason: 'NOT_THERE', note: 'x'.repeat(201) }).expect(400);
    expect(await own()).toMatchObject({ status: 'IN_STOCK', needsCheck: true });
    // Every place that counts pharmacies says that one needs a check.
    const counted = (await records()).filter((r) => r.status === 'IN_STOCK').length;
    const { STOCK_READER } = await import('@wafra/shared');
    expect((await app.get(STOCK_READER, { strict: false }).countPharmaciesInStock({ productIds: ['egd-24475'] })).get('egd-24475')).toEqual({ inStockCount: counted, needsCheckCount: 1 });
    await http().post('/api/saved/medicines').set(patient).send({ id: 'egd-24475' }).expect(201);
    const { body: saved2 } = await http().get('/api/saved').set(patient).expect(200);
    expect(saved2.medicines.find((m: { productId: string }) => m.productId === 'egd-24475')).toMatchObject({ inStock: counted, needsCheck: 1 });
    await http().delete('/api/saved/medicines').set(patient).send({ id: 'egd-24475' }).expect(200);

    const inbox = await http().get('/api/pharmacy/reports').set(pharmacist).expect(200);
    expect(inbox.body.find((r: { id: string }) => r.id === saved.id)).toMatchObject({ product: { tradeName: 'Panadol Advance 500 mg 48 Tablets' }, status: 'IN_STOCK' });
    expect(inbox.text).not.toContain(deviceId);

    await http().post(`/api/pharmacy/reports/${saved.id}/resolve`).set(as('seed-pharmacist-01')).send({ status: 'OUT' }).expect(404);
    await http().post(`/api/pharmacy/reports/${saved.id}/resolve`).set(pharmacist).send({ status: 'OUT' }).expect(201);
    expect(await own()).toMatchObject({ status: 'OUT', needsCheck: false });

    // A normal stock update clears the flag too.
    await send({ stockRecordId, reason: 'WRONG_ITEM' }, `${deviceId}-b`).expect(201);
    expect((await own()).needsCheck).toBe(true);
    await http().post('/api/stock/egd-24475/confirm').set(pharmacist).expect(201);
    expect((await own()).needsCheck).toBe(false);
    expect((await http().get('/api/pharmacy/reports').set(pharmacist).expect(200)).body).toEqual([]);
  });

  it('shows shortages and exports them without anything about patients', async () => {
    const admin = as('seed-admin');
    const { body } = await http().get('/api/admin/insights').set(admin).expect(200);
    expect(body.outNow).toBeGreaterThan(0);
    expect(body.totalReports).toBeGreaterThan(1);
    expect(body.byMedicine.length).toBeLessThanOrEqual(10);
    expect(body.byMedicine[0]).toMatchObject({ out: expect.any(Number), product: { tradeName: expect.any(String) } });
    expect(body.byMedicine[0].out).toBeGreaterThan(0);
    expect(body.byPeriod.at(-1).out).toBeGreaterThan(0);
    const csv = await http().get('/api/admin/insights/export.csv').set(admin).expect(200);
    expect(csv.text).toContain('"month","district","marked_out","marked_low","reports"');
    for (const secret of [deviceId, '+2010', 'Shelf was empty']) expect(csv.text).not.toContain(secret);
    await http().get('/api/admin/insights?from=2026-13-01').set(admin).expect(400);
    await http().get('/api/admin/insights').set(patient).expect(403);
  });

  it('saves real medicines and approved pharmacies once, with their availability', async () => {
    await http().post('/api/saved/medicines').set(patient).send({ id: 'made-up' }).expect(404);
    await http().post('/api/saved/medicines').set(patient).send({ id: 'egd-24475' }).expect(201);
    await http().post('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-07' }).expect(404);
    for (let i = 0; i < 2; i++) await http().post('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-12' }).expect(201);
    const { body } = await http().get('/api/saved').set(patient).expect(200);
    expect(body.medicines.find((m: { productId: string }) => m.productId === 'egd-24475')).toMatchObject({ product: { tradeName: 'Panadol Advance 500 mg 48 Tablets' } });
    expect(body.medicines[0].inStock).toBeGreaterThan(0);
    expect(body.pharmacies.filter((p: { pharmacyId: string }) => p.pharmacyId === 'seed-pharmacy-12')).toHaveLength(1);
    await http().delete('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-12' }).expect(200);
    await http().delete('/api/saved/medicines').set(patient).send({ id: 'egd-24475' }).expect(200);
  });
});
