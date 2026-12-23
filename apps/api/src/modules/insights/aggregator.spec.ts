import { describe, expect, it } from 'vitest';
import { Aggregator } from './aggregator.js';

const marina = { pharmacy: { district: 'Marina 5' } };
const center = { pharmacy: { district: 'City center' } };
const at = (iso: string) => new Date(iso);
const data = {
  shortages: [{ ...marina, productId: 'b', status: 'LOW' }, { ...marina, productId: 'a', status: 'OUT' }, { ...center, productId: 'a', status: 'LOW' }],
  changes: [{ ...marina, newStatus: 'OUT', createdAt: at('2026-11-30T22:30:00Z') }], // already 1 December in Egypt
  reports: [
    { ...marina, productId: 'a', reason: 'NOT_THERE' as const, createdAt: at('2026-12-02T10:00:00Z') },
    { ...center, productId: 'not-short', reason: 'CLOSED' as const, createdAt: at('2026-12-02T11:00:00Z') },
    { ...center, productId: 'a', reason: 'NOT_THERE' as const, createdAt: at('2026-12-03T10:00:00Z') },
  ],
};

describe('Aggregator', () => {
  it('counts shortages and reports by district, day and reason', () => {
    const r = Aggregator.aggregate(data, at('2026-11-30T22:00:00Z'), at('2026-12-03T21:59:59Z'));
    expect(r).toMatchObject({ outNow: 1, lowNow: 2, totalReports: 3, unit: 'day' });
    expect(r.byReason[0]).toEqual({ reason: 'NOT_THERE', count: 2 });
    expect(r.byDistrict).toEqual([
      { district: 'Marina 5', out: 1, low: 1, reports: 1 },
      { district: 'City center', out: 0, low: 1, reports: 2 },
    ]);
    expect(r.byMedicine).toEqual([
      { productId: 'a', out: 1, low: 1, reports: 2 },
      { productId: 'b', out: 0, low: 1, reports: 0 },
    ]);
    expect(r.byPeriod).toEqual([
      { period: '2026-12-01', out: 1, low: 0, reports: 0 },
      { period: '2026-12-02', out: 0, low: 0, reports: 2 },
      { period: '2026-12-03', out: 0, low: 0, reports: 1 },
    ]);
  });

  it('uses months for long periods and in the export', () => {
    expect(Aggregator.aggregate(data, at('2026-01-01T00:00:00Z'), at('2026-12-31T00:00:00Z'))).toMatchObject({ unit: 'month', byPeriod: [{ period: '2026-12', reports: 3 }] });
    expect(Aggregator.byMonth(data)).toEqual([
      { month: '2026-12', district: 'City center', out: 0, low: 0, reports: 2 },
      { month: '2026-12', district: 'Marina 5', out: 1, low: 0, reports: 1 },
    ]);
  });
});
