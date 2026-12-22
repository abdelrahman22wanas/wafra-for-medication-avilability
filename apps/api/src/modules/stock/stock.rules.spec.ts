import { describe, expect, it } from 'vitest';
import { canUndo, haversineKm, isCoolingDown, isStaleUpdate } from './stock.rules.js';

const t = (s: number) => new Date(1_700_000_000_000 + s * 1000);

describe('undo window (17.2)', () => {
  it('allows undo within 4 s', () => expect(canUndo(t(0), t(3.9))).toBe(true));
  it('allows exactly 4 s', () => expect(canUndo(t(0), t(4))).toBe(true));
  it('rejects after 4 s', () => expect(canUndo(t(0), t(4.1))).toBe(false));
});

describe('restock alert cooldown (22.x)', () => {
  it('no previous notification: not cooling down', () => expect(isCoolingDown(null)).toBe(false));
  it('within 24 h: cooling down', () => expect(isCoolingDown(t(0), t(23 * 3600))).toBe(true));
  it('after 24 h: allowed again', () => expect(isCoolingDown(t(0), t(24 * 3600 + 1))).toBe(false));
});

describe('sync newest wins (17.3)', () => {
  it('server newer than client: stale', () => expect(isStaleUpdate(t(10), t(5))).toBe(true));
  it('client newer: apply', () => expect(isStaleUpdate(t(5), t(10))).toBe(false));
  it('no server record: apply', () => expect(isStaleUpdate(null, t(1))).toBe(false));
});

describe('haversine', () => {
  it('El Alamein to Marsa Matrouh is roughly 230 km', () => {
    const d = haversineKm(30.8333, 28.9544, 31.3543, 27.2373);
    expect(d).toBeGreaterThan(150);
    expect(d).toBeLessThan(260);
  });
  it('same point is 0', () => expect(haversineKm(30, 28, 30, 28)).toBeCloseTo(0));
});
