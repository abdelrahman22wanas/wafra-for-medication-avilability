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

run('S13 reservations (e2e)', () => {
  let app: INestApplication<App>;
  let db: import('../src/prisma/prisma.service.js').PrismaService;
  const as = (user: string) => ({ 'x-dev-user': user });
  const http = () => request(app.getHttpServer());
  const patient = as('seed-patient-2');
  const pharmacist = as('seed-pharmacist-01');
  const stranger = as('seed-pharmacist-03');
  const recordId = async (productId: string, pharmacyId = 'seed-pharmacy-01') =>
    (await db.stockRecord.findUniqueOrThrow({ where: { pharmacyId_productId: { pharmacyId, productId } } })).id;
  const reserve = (stockRecordId: string, quantity = 1) => http().post('/api/orders').set(patient).send({ stockRecordId, quantity });
  const mine = async () => (await http().get('/api/orders').set(patient).expect(200)).body as { id: string; status: string; cancelledBy: string | null }[];
  const move = (id: string, status: string, who = pharmacist) => http().patch(`/api/pharmacy/orders/${id}`).set(who).send({ status });
  const clear = () => db.order.deleteMany({ where: { patientId: 'seed-patient-2' } });

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { AppModule } = await import('../src/app.module.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    db = app.get(PrismaService);
    await clear();
    await http().put('/api/stock/egd-24475').set(pharmacist).send({ status: 'IN_STOCK' }).expect(200);
  });
  afterEach(clear);
  afterAll(async () => {
    await app?.close();
  });

  it('goes from reserved to ready to collected, and only in that order', async () => {
    const { body } = await reserve(await recordId('egd-24475'), 2).expect(201);
    expect(body.code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    expect((await mine())[0]).toMatchObject({
      id: body.id, code: body.code, status: 'RESERVED', pharmacy: { name: 'El Shifa Pharmacy' },
      items: [{ quantity: 2, product: { tradeName: 'Panadol Advance 500 mg 48 Tablets' } }],
    });

    const inbox = await http().get('/api/pharmacy/orders').set(pharmacist).expect(200);
    expect(inbox.body.find((o: { id: string }) => o.id === body.id)).toMatchObject({ code: body.code, status: 'RESERVED' });
    for (const secret of ['patient', '+2010']) expect(inbox.text).not.toContain(secret);

    await move(body.id, 'COLLECTED').expect(409);
    await move(body.id, 'READY').expect(200);
    await move(body.id, 'READY').expect(409);
    await move(body.id, 'COLLECTED').expect(200);
    await move(body.id, 'CANCELLED').expect(409);
    await http().post(`/api/orders/${body.id}/cancel`).set(patient).expect(409);
    expect((await mine())[0]).toMatchObject({ status: 'COLLECTED', cancelledBy: null });
  });

  it('can be cancelled by either side, and says which', async () => {
    const id = await recordId('egd-24475');
    const first = (await reserve(id).expect(201)).body;
    await http().post(`/api/orders/${first.id}/cancel`).set(patient).expect(201);
    const second = (await reserve(id).expect(201)).body; // possible again after the cancel
    await move(second.id, 'CANCELLED').expect(200);
    const by = new Map((await mine()).map((o) => [o.id, o.cancelledBy]));
    expect([by.get(first.id), by.get(second.id)]).toEqual(['PATIENT', 'PHARMACIST']);
  });

  it('refuses what is out of stock, made up, or too many', async () => {
    const { id, productId } = await db.stockRecord.findFirstOrThrow({ where: { pharmacyId: 'seed-pharmacy-01', status: 'OUT' } });
    expect((await reserve(id).expect(409)).body.code).toBe('NOT_IN_STOCK');
    expect(productId).toMatch(/^egd-/);
    await reserve('made-up').expect(404);
    for (const quantity of [0, 4, 1.5]) await reserve(await recordId('egd-24475'), quantity).expect(400);

    const available = await db.stockRecord.findMany({ where: { status: { not: 'OUT' }, pharmacy: { status: 'APPROVED' } }, take: 6 });
    for (const r of available.slice(0, 5)) await reserve(r.id).expect(201);
    expect((await reserve(available[5].id).expect(409)).body.code).toBe('TOO_MANY_ORDERS');
  });

  it('saves one reservation when the button is pressed twice', async () => {
    const id = await recordId('egd-24475');
    const answers = await Promise.all([reserve(id), reserve(id)]);
    expect(answers.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(await mine()).toHaveLength(1);
  });

  it('keeps other people out', async () => {
    const { body } = await reserve(await recordId('egd-24475')).expect(201);
    await move(body.id, 'READY', stranger).expect(404);
    await http().post(`/api/orders/${body.id}/cancel`).set(as('seed-patient-1')).expect(404);
    expect((await http().get('/api/orders').set(as('seed-patient-1')).expect(200)).text).not.toContain(body.code);
    await http().get('/api/orders').set(pharmacist).expect(403);
    await http().get('/api/pharmacy/orders').set(patient).expect(403);
  });
});
