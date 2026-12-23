import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

// Runs against a real, migrated and seeded database (pnpm db:migrate && pnpm db:seed).
// Skipped when DATABASE_URL is not set, so `pnpm test` stays green without a database.
const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);
process.env.SMS_MODE = 'dev';

const run = process.env.DATABASE_URL ? describe : describe.skip;
const adminLogin = { email: 'admin@wafra.local', password: process.env.ADMIN_SEED_PASSWORD || 'wafra-admin-dev' };
const phone = () => `+2010${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

run('S1 + S2 flow (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const { Test } = await import('@nestjs/testing');
    const { default: cookieParser } = await import('cookie-parser');
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  async function signIn(agent: ReturnType<typeof request.agent>, number: string) {
    const sent = await agent.post('/api/auth/otp/request').send({ phone: number }).expect(200);
    expect(sent.body.devCode).toMatch(/^\d{6}$/);
    return agent.post('/api/auth/otp/verify').send({ phone: number, code: sent.body.devCode }).expect(200);
  }

  it('blocks a code after 5 wrong tries', async () => {
    const agent = request.agent(app.getHttpServer());
    const number = phone();
    const sent = await agent.post('/api/auth/otp/request').send({ phone: number }).expect(200);
    const wrong = sent.body.devCode === '000000' ? '111111' : '000000';
    for (let left = 4; left >= 0; left--) {
      const res = await agent.post('/api/auth/otp/verify').send({ phone: number, code: wrong });
      expect(res.body.code).toBe(left === 0 ? 'CODE_BLOCKED' : 'WRONG_CODE');
    }
    const res = await agent.post('/api/auth/otp/verify').send({ phone: number, code: sent.body.devCode });
    expect(res.status).toBe(423);
  });

  it('locks an admin email after 5 tries, even when they arrive together', async () => {
    const login = (body: object) => request(app.getHttpServer()).post('/api/admin/auth/login').send(body);
    const email = `e2e-${Date.now()}@wafra.local`;
    const tries = await Promise.all(Array.from({ length: 8 }, () => login({ email, password: 'wrong' })));
    expect(tries.map((r) => r.status).toSorted((a, b) => a - b)).toEqual([401, 401, 401, 401, 401, 429, 429, 429]);
    // Another email is not affected, and the right password clears earlier mistakes.
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 4; i++) await login({ ...adminLogin, password: 'wrong' }).expect(401);
      await login(adminLogin).expect(200);
    }
  });

  it('keeps a name and a unique username', async () => {
    const [first, second] = [request.agent(app.getHttpServer()), request.agent(app.getHttpServer())];
    await request(app.getHttpServer()).put('/api/me/profile').send({ name: 'Mona Adel', username: 'mona' }).expect(401);
    await signIn(first, phone());
    await signIn(second, phone());
    expect((await first.get('/api/me').expect(200)).body).toMatchObject({ name: null, username: null });

    const username = `e2e${Date.now()}`;
    await first.put('/api/me/profile').send({ name: ' منى  عادل ', username: username.toUpperCase() }).expect(200);
    expect((await first.get('/api/me').expect(200)).body).toMatchObject({ name: 'منى عادل', username });

    const taken = await second.put('/api/me/profile').send({ name: 'Omar Hassan', username }).expect(409);
    expect(taken.body.code).toBe('USERNAME_TAKEN');
    await second.put('/api/me/profile').send({ name: '', username: 'x' }).expect(400);
    // Saving your own username again is fine, and deleting the account frees it.
    await first.put('/api/me/profile').send({ name: 'Mona Adel', username }).expect(200);
    await first.delete('/api/me').expect(200);
    await second.put('/api/me/profile').send({ name: 'Omar Hassan', username }).expect(200);
    await second.delete('/api/me').expect(200);
  });

  it('sends the security headers on every answer', async () => {
    for (const path of ['/api/health', '/api/me', '/api/nothing-here']) {
      const { headers } = await request(app.getHttpServer()).get(path);
      expect(headers).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'cache-control': 'no-store' });
      expect(headers).not.toHaveProperty('x-powered-by');
    }
  });

  it('pharmacist registers, waits, and is approved by the admin', async () => {
    const pharmacist = request.agent(app.getHttpServer());
    const signedIn = await signIn(pharmacist, phone());
    expect(signedIn.body.needsRole).toBe(true);
    await pharmacist.post('/api/auth/role').send({ role: 'PHARMACIST' }).expect(200);
    expect((await pharmacist.get('/api/pharmacies/me/status').expect(200)).body.status).toBe('NONE');

    const license = `E2E-${Date.now()}`;
    await pharmacist
      .post('/api/pharmacies/register')
      .field('name', 'E2E Test Pharmacy')
      .field('licenseNumber', license)
      .field('phone', '01012345678')
      .field('address', '1 Test Street')
      .field('district', 'North Coast')
      .field('latitude', '30.83')
      .field('longitude', '28.95')
      .attach('license', Buffer.from('%PDF-1.4 test'), { filename: 'license.pdf', contentType: 'application/pdf' })
      .expect(201);
    const pending = await pharmacist.get('/api/pharmacies/me/status').expect(200);
    expect(pending.body.status).toBe('PENDING');

    // A patient-only or signed-out caller cannot reach admin routes.
    await request(app.getHttpServer()).get('/api/admin/pharmacies').expect(401);
    await pharmacist.get('/api/admin/pharmacies').expect(403);

    const admin = request.agent(app.getHttpServer());
    await admin
      .post('/api/admin/auth/login')
      .send(adminLogin)
      .expect(200);
    const queue = await admin.get('/api/admin/pharmacies?status=PENDING').expect(200);
    const mine = queue.body.find((p: { licenseNumber: string }) => p.licenseNumber === license);
    expect(mine).toBeTruthy();
    await admin.get(`/api/admin/pharmacies/${mine.id}/license`).expect(200);
    await admin.post(`/api/admin/pharmacies/${mine.id}/approve`).expect(200);

    expect((await pharmacist.get('/api/pharmacies/me/status').expect(200)).body.status).toBe('APPROVED');

    // Clean up: deleting the account removes the pharmacy too.
    await pharmacist.delete('/api/me').expect(200);
    await pharmacist.get('/api/me').expect(401);
  });

  describe('license numbers', () => {
    const agents: ReturnType<typeof request.agent>[] = [];
    const register = (agent: ReturnType<typeof request.agent>, license: string) =>
      agent
        .post('/api/pharmacies/register')
        .field({ name: 'E2E License Pharmacy', licenseNumber: license, phone: '01012345678', address: '1 Test Street', district: 'North Coast' })
        .field({ latitude: '30.83', longitude: '28.95' })
        .attach('license', Buffer.from('%PDF-1.4 test'), { filename: 'license.pdf', contentType: 'application/pdf' });
    async function pharmacist() {
      const agent = request.agent(app.getHttpServer());
      agents.push(agent);
      await signIn(agent, phone());
      await agent.post('/api/auth/role').send({ role: 'PHARMACIST' }).expect(200);
      return agent;
    }
    async function queue() {
      const admin = request.agent(app.getHttpServer());
      await admin
        .post('/api/admin/auth/login')
        .send(adminLogin)
        .expect(200);
      return (await admin.get('/api/admin/pharmacies').expect(200)).body as {
        licenseNumber: string;
        officialMatches: { name: string; address: string }[];
      }[];
    }
    afterEach(async () => {
      for (const agent of agents.splice(0)) await agent.delete('/api/me').expect(200);
    });

    it('accepts a short official number and shows the admin who has it', async () => {
      await register(await pharmacist(), '٥٨٩').expect(201);
      const rows = await queue();
      const mine = rows.find((p) => p.licenseNumber === '589');
      expect(mine?.officialMatches).toHaveLength(1);
      expect(mine?.officialMatches[0].address).toBeTruthy();
      expect(rows.find((p) => p.licenseNumber.startsWith('PH-ALM-'))?.officialMatches).toEqual([]);

      const taken = await register(await pharmacist(), '0589').expect(409);
      expect(taken.body.code).toBe('LICENSE_TAKEN');
    });

    it('lets two pharmacies share a number only when the official list does', async () => {
      await register(await pharmacist(), '103').expect(201);
      await register(await pharmacist(), '103').expect(201);
      await register(await pharmacist(), '103').expect(409);
      expect((await queue()).filter((p) => p.licenseNumber === '103').map((p) => p.officialMatches.length)).toEqual([2, 2]);
    });

    it('accepts only one of two requests sent at the same time', async () => {
      const [a, b] = [await pharmacist(), await pharmacist()];
      const license = `E2E-${Date.now()}`;
      const sent = await Promise.all([register(a, license), register(b, license)]);
      expect(sent.map((r) => r.status).toSorted((a, b) => a - b)).toEqual([201, 409]);
    });
  });
});
