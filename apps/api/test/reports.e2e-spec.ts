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
  const body = { stockRecordId: `e2e-${Date.now()}`, pharmacyId: 'seed-pharmacy-12', productId: 'p1', reason: 'NOT_THERE', note: 'Shelf was empty' };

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

  it('takes one report per device, record and day, and never shows the pharmacy who sent it', async () => {
    const send = (data: object) => http().post('/api/reports').set(as('seed-patient-1')).set('x-device-id', deviceId).send(data);
    const { body: saved } = await send(body).expect(201);
    await send(body).expect(409);
    await send({ ...body, pharmacyId: 'seed-pharmacy-07' }).expect(404); // still waiting for approval
    await send({ ...body, note: 'x'.repeat(201) }).expect(400);

    const inbox = await http().get('/api/pharmacy/reports').set(as('seed-pharmacist-12')).expect(200);
    expect(inbox.body.map((r: { id: string }) => r.id)).toContain(saved.id);
    expect(inbox.text).not.toContain(deviceId);

    await http().post(`/api/pharmacy/reports/${saved.id}/resolve`).set(as('seed-pharmacist-01')).expect(404);
    await http().post(`/api/pharmacy/reports/${saved.id}/resolve`).set(as('seed-pharmacist-12')).expect(201);
    const csv = await http().get('/api/admin/insights/export.csv').set(as('seed-admin')).expect(200);
    expect(csv.text).toContain('"NOT_THERE"');
    expect(csv.text).not.toContain(deviceId);
    await http().get('/api/admin/insights').set(as('seed-patient-1')).expect(403);
  });

  it('saves only approved pharmacies, once', async () => {
    const patient = as('seed-patient-1');
    await http().post('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-07' }).expect(404);
    await http().post('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-12' }).expect(201);
    await http().post('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-12' }).expect(201);
    const list = await http().get('/api/saved').set(patient).expect(200);
    expect(list.body.pharmacies.filter((p: { pharmacyId: string }) => p.pharmacyId === 'seed-pharmacy-12')).toHaveLength(1);
    await http().delete('/api/saved/pharmacies').set(patient).send({ id: 'seed-pharmacy-12' }).expect(200);
  });
});
