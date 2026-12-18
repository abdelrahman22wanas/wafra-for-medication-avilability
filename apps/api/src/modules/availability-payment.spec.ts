import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AvailabilityRecord, ConfidenceEvaluator, PharmacyRanker } from './stock/availability-aggregator.js';
import { CallbackVerifier, PaymobTransaction } from './payment/callback-verifier.js';

const NOW = new Date('2026-01-01T12:00:00.000Z');

describe('Availability ranking', () => {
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

  it('marks records older than 24 hours unconfirmed and retains them', () => {
    const old = sample({ confirmedAt: new Date(NOW.getTime() - 25 * 60 * 60 * 1000) });
    expect(new ConfidenceEvaluator().evaluate(old, NOW).freshness).toBe('UNCONFIRMED');
    expect(new PharmacyRanker().rank([old], NOW)).toHaveLength(1);
  });

  it('puts available and open pharmacies ahead of unavailable ones', () => {
    const ranked = new PharmacyRanker().rank([
      sample({ pharmacyId: 'out', status: 'OUT' }),
      sample({ pharmacyId: 'in', status: 'IN_STOCK' }),
    ], NOW);
    expect(ranked.map((record) => record.pharmacyId)).toEqual(['in', 'out']);
  });

  it('includes needs-check records in the summary and lowers their confidence', () => {
    const record = sample({ needsCheck: true });
    expect(new ConfidenceEvaluator().evaluate(record, NOW).confidence).toBe(0.45);
    expect(new PharmacyRanker().summary([record])).toEqual({ inStock: 1, needsCheck: 1, total: 1 });
  });

  it('does not use payment or order properties as ranking inputs', () => {
    const ranked = new PharmacyRanker().rank([
      { ...sample({ pharmacyId: 'unpaid' }), payment: 'PAID' } as AvailabilityRecord,
      { ...sample({ pharmacyId: 'paid' }), payment: 'UNPAID' } as AvailabilityRecord,
    ], NOW);
    expect(ranked.map((record) => record.pharmacyId)).toEqual(['paid', 'unpaid']);
  });
});

describe('Paymob callback HMAC verification', () => {
  const secret = 'test-hmac-secret';
  const transaction: PaymobTransaction = {
    amount_cents: 25000,
    created_at: '2026-01-01T12:00:00.000Z',
    currency: 'EGP',
    error_occured: false,
    has_parent_transaction: false,
    id: 12345,
    integration_id: 678,
    is_3d_secure: true,
    is_auth: true,
    is_capture: true,
    is_refunded: false,
    is_standalone_payment: true,
    is_voided: false,
    order: { id: 987 },
    owner: 111,
    parent_transaction: null,
    success: true,
  };

  function sign(payload: PaymobTransaction): string {
    const fields = [
      'amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id',
      'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment',
      'is_voided', 'order.id', 'owner', 'parent_transaction',
    ];
    const canonical = fields.map((field) => {
      const value = field === 'order.id' ? (payload.order as { id: number }).id : payload[field];
      return value == null ? '' : typeof value === 'boolean' ? String(value).toLowerCase() : String(value);
    }).join('');
    return createHmac('sha512', secret).update(canonical).digest('hex');
  }

  it('accepts the correct signature', () => {
    expect(new CallbackVerifier().verify(transaction, sign(transaction), secret)).toBe(true);
  });

  it('rejects tampering, malformed signatures and missing secrets', () => {
    const verifier = new CallbackVerifier();
    expect(verifier.verify({ ...transaction, amount_cents: 1 }, sign(transaction), secret)).toBe(false);
    expect(verifier.verify(transaction, 'abc', secret)).toBe(false);
    expect(verifier.verify(transaction, sign(transaction), '')).toBe(false);
  });
});
