import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { InformationModule } from '../information/information.module.js';
import { FakeCatalogueModule } from './catalogue.fake.js';
import { createFakeSearchDb } from './search-db.fake.js';
import { SearchModule } from './search.module.js';
import { SEARCH_DB } from './search.repository.js';
import { StubsModule } from './stubs/stubs.module.js';

describe('Search and information endpoints', () => {
  let app: INestApplication;
  const device = { 'x-device-id': 'device-test-1234' };

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [FakeCatalogueModule, StubsModule, SearchModule, InformationModule],
    })
      .overrideProvider(SEARCH_DB)
      .useValue(createFakeSearchDb())
      .compile();
    app = mod.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  it('GET /search finds Panadol by its Arabic name and records the search', async () => {
    const res = await request(app.getHttpServer()).get('/search').query({ q: 'بنادول' }).set(device).expect(200);
    expect(res.body.results[0].nameEn).toBe('Panadol');
    const recent = await request(app.getHttpServer()).get('/search/recent').set(device).expect(200);
    expect(recent.body[0].query).toBe('بنادول');
  });

  it('GET /search rejects a missing device id and an empty query', async () => {
    await request(app.getHttpServer()).get('/search').query({ q: 'x' }).expect(400);
    await request(app.getHttpServer()).get('/search').query({ q: '' }).set(device).expect(400);
  });

  it('GET /barcode/:code never guesses an unknown barcode', async () => {
    const res = await request(app.getHttpServer()).get('/barcode/6221234567890').expect(200);
    expect(res.body.status).toBe('UNKNOWN');
    await request(app.getHttpServer()).get('/barcode/abc').expect(400);
  });

  it('POST /barcode/link links an unknown barcode, then it resolves', async () => {
    await request(app.getHttpServer()).post('/barcode/link').set(device).send({ code: '6221234567890', productId: 'p1' }).expect(201);
    const res = await request(app.getHttpServer()).get('/barcode/6221234567890').expect(200);
    expect(res.body.status).toBe('FOUND');
  });

  it('GET /medicines/common is not swallowed by /medicines/:id', async () => {
    const res = await request(app.getHttpServer()).get('/medicines/common').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /medicines/:id returns details and 404 for unknown ids', async () => {
    const res = await request(app.getHttpServer()).get('/medicines/p1').expect(200);
    expect(res.body.priceNotice).toBe('medicine.priceNotice');
    await request(app.getHttpServer()).get('/medicines/nope').expect(404);
  });
});
