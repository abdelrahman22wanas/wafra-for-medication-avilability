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

run('S8 + S11 flow (e2e)', () => {
  let app: INestApplication<App>;
  const as = (user: string) => ({ 'x-dev-user': user });
  const PHARMACIST = as('seed-pharmacist-12');
  const PATIENT = as('seed-patient-3');
  const http = () => request(app.getHttpServer());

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

  it('updates stock, tells the follower, writes the audit log and undoes once', async () => {
    await http().put('/api/stock/egd-24475').set(PHARMACIST).send({ status: 'OUT' }).expect(200);
    const alert = await http().post('/api/alerts').set(PATIENT).send({ productId: 'egd-24475', radiusKm: 50, lat: 30.85, lng: 28.96 }).expect(201);

    const saved = await http().put('/api/stock/egd-24475').set(PHARMACIST).send({ status: 'IN_STOCK' }).expect(200);
    const news = await http().get('/api/notifications').set(PATIENT).expect(200);
    expect(news.body[0]).toMatchObject({ product: { tradeName: 'Panadol Advance 500 mg 48 Tablets' }, pharmacyName: 'Mediterranean Pharmacy' });

    await http().post(`/api/stock/undo/${saved.body.updateId}`).set(PHARMACIST).expect(201);
    await http().post(`/api/stock/undo/${saved.body.updateId}`).set(PHARMACIST).expect(409);
    const audit = await http().get('/api/stock/audit').set(PHARMACIST).expect(200);
    expect(audit.body[0]).toMatchObject({ action: 'UNDO', newStatus: 'OUT', product: { id: 'egd-24475' } });

    const list = await http().get('/api/alerts').set(PATIENT).expect(200);
    expect(list.body.find((a: { id: string }) => a.id === alert.body.id).product.tradeName).toBe('Panadol Advance 500 mg 48 Tablets');
    await http().delete(`/api/alerts/${alert.body.id}`).set(as('seed-patient-2')).expect(404);
    await http().delete(`/api/alerts/${alert.body.id}`).set(PATIENT).expect(204);
  });

  it('refuses patients, pharmacies that are not approved, and unknown medicines', async () => {
    await http().put('/api/stock/egd-24475').expect(401);
    await http().put('/api/stock/egd-24475').set(PATIENT).send({ status: 'LOW' }).expect(403);
    await http().put('/api/stock/egd-24475').set(as('seed-pharmacist-07')).send({ status: 'LOW' }).expect(403);
    await http().put('/api/stock/nope').set(PHARMACIST).send({ status: 'LOW' }).expect(404);
    await http().post('/api/alerts').set(PATIENT).send({ productId: 'nope', radiusKm: 5, lat: 30, lng: 29 }).expect(404);
  });

  it('saves overnight hours and refuses overlapping ones', async () => {
    const before = await http().get('/api/hours').set(PHARMACIST).expect(200);
    const night = { weekday: 1, opensAt: '20:00', closesAt: '04:00', isDuty: false };
    const saved = await http().put('/api/hours').set(PHARMACIST).send({ periods: [night] }).expect(200);
    expect(saved.body).toHaveLength(1);
    const clash = { weekday: 2, opensAt: '03:00', closesAt: '10:00', isDuty: false };
    await http().put('/api/hours').set(PHARMACIST).send({ periods: [night, clash] }).expect(400);
    const periods = before.body.map(({ weekday, opensAt, closesAt, isDuty }: typeof night) => ({ weekday, opensAt, closesAt, isDuty }));
    await http().put('/api/hours').set(PHARMACIST).send({ periods }).expect(200);
  });
});
