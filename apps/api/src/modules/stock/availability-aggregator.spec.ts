import { describe, expect, it } from 'vitest';
import { AvailabilityAggregator, type AvailabilityRecord, ConfidenceEvaluator, PharmacyRanker } from './availability-aggregator.js';

const NOW = new Date('2026-01-01T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;

const sample = (overrides: Partial<AvailabilityRecord> = {}): AvailabilityRecord => ({
  pharmacyId: 'pharmacy-a',
  productId: 'product-a',
  status: 'IN_STOCK',
  confirmedAt: new Date(NOW.getTime() - 60_000),
  distanceKm: 2,
  isOpenNow: true,
  reliability: 0.9,
  ...overrides,
});

describe('ConfidenceEvaluator', () => {
  const evaluator = new ConfidenceEvaluator();

  it('treats stock confirmed within 24 hours as fresh', () => {
    expect(evaluator.evaluate(sample({ confirmedAt: new Date(NOW.getTime() - 24 * HOUR) }), NOW).freshness).toBe('FRESH');
  });

  it('marks stock older than 24 hours unconfirmed and halves its confidence', () => {
    const old = sample({ confirmedAt: new Date(NOW.getTime() - 25 * HOUR) });
    expect(evaluator.evaluate(old, NOW)).toEqual({ freshness: 'UNCONFIRMED', confidence: 0.45 });
  });

  it('lowers confidence for records that need a check', () => {
    expect(evaluator.evaluate(sample({ needsCheck: true }), NOW).confidence).toBe(0.45);
  });
});

describe('PharmacyRanker', () => {
  const ranker = new PharmacyRanker();

  it('keeps unconfirmed records visible', () => {
    const old = sample({ confirmedAt: new Date(NOW.getTime() - 25 * HOUR) });
    expect(ranker.rank([old], NOW)).toHaveLength(1);
  });

  it('puts in-stock pharmacies ahead of out-of-stock ones', () => {
    const ranked = ranker.rank([sample({ pharmacyId: 'out', status: 'OUT' }), sample({ pharmacyId: 'in' })], NOW);
    expect(ranked.map((r) => r.pharmacyId)).toEqual(['in', 'out']);
  });

  it('keeps stock status ahead of distance: far IN_STOCK ranks above nearby LOW', () => {
    const ranked = ranker.rank(
      [
        sample({ pharmacyId: 'near-low', status: 'LOW', distanceKm: 0.2 }),
        sample({ pharmacyId: 'far-in-stock', status: 'IN_STOCK', distanceKm: 40 }),
      ],
      NOW,
    );
    expect(ranked.map((record) => record.pharmacyId)).toEqual(['far-in-stock', 'near-low']);
  });

  it('summarises in-stock and needs-check counts', () => {
    expect(ranker.summary([sample({ needsCheck: true }), sample({ status: 'OUT' })])).toEqual({
      inStock: 1,
      needsCheck: 1,
      total: 2,
    });
  });

  it('ignores payment and order data: the score is the same with or without it', () => {
    const plain = sample({ pharmacyId: 'same' });
    const [without] = ranker.rank([plain], NOW);
    const [paid] = ranker.rank([{ ...plain, payment: 'PAID', orderCount: 99 } as AvailabilityRecord], NOW);
    const [unpaid] = ranker.rank([{ ...plain, payment: 'UNPAID' } as AvailabilityRecord], NOW);
    expect(paid.rankScore).toBe(without.rankScore);
    expect(unpaid.rankScore).toBe(without.rankScore);
  });
});

describe('AvailabilityAggregator', () => {
  it('returns the ranked pharmacies and the summary together, hiding nothing', () => {
    const result = new AvailabilityAggregator().aggregate(
      [
        sample({ pharmacyId: 'out', status: 'OUT' }),
        sample({ pharmacyId: 'stale', confirmedAt: new Date(NOW.getTime() - 30 * HOUR) }),
        sample({ pharmacyId: 'check', needsCheck: true }),
        sample({ pharmacyId: 'best' }),
      ],
      NOW,
    );
    expect(result.pharmacies).toHaveLength(4);
    expect(result.pharmacies[0].pharmacyId).toBe('best');
    expect(result.pharmacies.at(-1)?.pharmacyId).toBe('out');
    expect(result.summary).toEqual({ inStock: 3, needsCheck: 1, total: 4 });
  });

  it('handles a medicine nobody stocks', () => {
    expect(new AvailabilityAggregator().aggregate([], NOW)).toEqual({
      pharmacies: [],
      summary: { inStock: 0, needsCheck: 0, total: 0 },
    });
  });
});
