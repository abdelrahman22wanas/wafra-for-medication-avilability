import { describe, expect, it } from 'vitest';
import type { VerificationService } from '../verification/verification.service.js';
import type { StockCatalogue } from './catalogue.port.js';
import type { RestockAlertManager } from './restock-alert.manager.js';
import type { StockChange, StockRepository } from './stock.repository.js';
import { SyncProcessor } from './sync-processor.js';

const NOW = new Date('2026-12-22T12:00:00Z');
const minutesAgo = (n: number) => new Date(NOW.getTime() - n * 60_000);

function setup(serverConfirmedAt?: Date) {
  const saved = new Map<string, { status: string; confirmedAt: Date }>();
  if (serverConfirmedAt) saved.set('p1', { status: 'OUT', confirmedAt: serverConfirmedAt });
  const repo = {
    findRecord: async (_pharmacy: string, productId: string) => saved.get(productId) ?? null,
    applyChange: async (c: StockChange) => {
      saved.set(c.productId, { status: c.status, confirmedAt: c.confirmedAt! });
    },
  } as unknown as StockRepository;
  const catalogue: StockCatalogue = {
    getProduct: async (id) => (id === 'p1' ? { id, tradeName: 'Panadol', tradeNameAr: null } : null),
    queryIndex: async () => [],
  };
  const verification = { isApproved: async () => true } as unknown as VerificationService;
  const alerts = { onInStock: async () => 0 } as unknown as RestockAlertManager;
  return { saved, sync: new SyncProcessor(repo, verification, catalogue, alerts) };
}

describe('SyncProcessor (17.3)', () => {
  it('applies two updates of one medicine in order, so the newest wins', async () => {
    const { saved, sync } = setup();
    const result = await sync.sync('ph', 'u', [
      { productId: 'p1', status: 'OUT', clientTimestamp: minutesAgo(5) },
      { productId: 'p1', status: 'IN_STOCK', clientTimestamp: minutesAgo(30) },
    ], NOW);
    expect(saved.get('p1')?.status).toBe('OUT');
    expect(result.skipped).toEqual([]);
  });

  it('keeps the time of the offline update instead of calling it freshly confirmed', async () => {
    const { saved, sync } = setup();
    await sync.sync('ph', 'u', [{ productId: 'p1', status: 'LOW', clientTimestamp: minutesAgo(90) }], NOW);
    expect(saved.get('p1')?.confirmedAt).toEqual(minutesAgo(90));
  });

  it('skips an update older than the server record, and a medicine that does not exist', async () => {
    const { saved, sync } = setup(minutesAgo(1));
    const result = await sync.sync('ph', 'u', [
      { productId: 'p1', status: 'LOW', clientTimestamp: minutesAgo(10) },
      { productId: 'nope', status: 'LOW', clientTimestamp: minutesAgo(10) },
    ], NOW);
    expect(result).toEqual({ applied: [], skipped: ['p1', 'nope'] });
    expect(saved.get('p1')?.status).toBe('OUT');
  });

  it('does not trust a phone clock that runs ahead', async () => {
    const { saved, sync } = setup();
    await sync.sync('ph', 'u', [{ productId: 'p1', status: 'LOW', clientTimestamp: new Date('2030-01-01') }], NOW);
    expect(saved.get('p1')?.confirmedAt).toEqual(NOW);
  });
});
