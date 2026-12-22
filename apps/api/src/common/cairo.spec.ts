import { describe, expect, it } from 'vitest';
import { cairoDay, cairoDayStart } from './cairo.js';

describe('Cairo days', () => {
  it('uses the day in Egypt, not in UTC', () => {
    expect(cairoDay(new Date('2026-12-21T22:30:00Z'))).toBe('2026-12-22');
  });
  it('starts a day at midnight in Egypt, in winter and in summer', () => {
    expect(cairoDayStart('2026-12-22').toISOString()).toBe('2026-12-21T22:00:00.000Z');
    expect(cairoDayStart('2026-07-01').toISOString()).toBe('2026-06-30T21:00:00.000Z');
    expect(cairoDayStart('2026-12-31', 1).toISOString()).toBe('2026-12-31T22:00:00.000Z');
  });
});
