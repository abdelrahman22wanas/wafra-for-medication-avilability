import { describe, expect, it } from 'vitest';
import { validatePeriods, Period } from './period-validator.js';
import { HoursManager } from './hours.manager.js';
import { isOpenAt, localParts } from './open-now-calculator.js';

const p = (weekday: number, opensAt: string, closesAt: string, isDuty = false): Period =>
  ({ weekday, opensAt, closesAt, isDuty });

describe('validatePeriods', () => {
  it('accepts a normal day', () => expect(validatePeriods([p(1, '09:00', '22:00')])).toEqual([]));
  it('accepts overnight', () => expect(validatePeriods([p(1, '22:00', '06:00')])).toEqual([]));
  it('rejects bad time', () => expect(validatePeriods([p(1, '25:00', '06:00')])).not.toEqual([]));
  it('rejects zero length', () => expect(validatePeriods([p(1, '09:00', '09:00')])).not.toEqual([]));
  it('rejects overlap on same day', () =>
    expect(validatePeriods([p(1, '09:00', '14:00'), p(1, '13:00', '20:00')])).not.toEqual([]));
  it('rejects overnight spilling into next day period', () =>
    expect(validatePeriods([p(1, '22:00', '06:00'), p(2, '05:00', '12:00')])).not.toEqual([]));
  it('allows back-to-back periods', () =>
    expect(validatePeriods([p(1, '09:00', '14:00'), p(1, '14:00', '20:00')])).toEqual([]));
  it('duty hours may overlap regular hours', () =>
    expect(validatePeriods([p(1, '09:00', '22:00'), p(1, '20:00', '23:59', true)])).toEqual([]));
  it('Saturday overnight wraps into Sunday', () =>
    expect(validatePeriods([p(6, '22:00', '06:00'), p(0, '05:00', '10:00')])).not.toEqual([]));
});

describe('isOpenAt', () => {
  const hours = [p(1, '09:00', '22:00'), p(1, '22:00', '06:00')]; // Monday, then overnight into Tuesday
  it('open mid-day', () => expect(isOpenAt(hours, 1, 12 * 60)).toBe(true));
  it('closed before opening', () => expect(isOpenAt(hours, 1, 8 * 60)).toBe(false));
  it('open after midnight (spill)', () => expect(isOpenAt(hours, 2, 3 * 60)).toBe(true));
  it('closed after spill ends', () => expect(isOpenAt(hours, 2, 6 * 60)).toBe(false));
  it('Saturday overnight spills into Sunday', () =>
    expect(isOpenAt([p(6, '22:00', '06:00')], 0, 60)).toBe(true));
});

describe('localParts', () => {
  it('converts UTC to Cairo weekday and minutes', () => {
    const r = localParts(new Date('2026-12-19T10:30:00Z')); // Saturday, Cairo is UTC+2 in winter
    expect(r.weekday).toBe(6);
    expect(r.minutes).toBe(12 * 60 + 30);
  });
});

describe('listOpenNow', () => {
  const day = (pharmacyId: string, weekday: number, opensAt: string, closesAt: string) => ({ id: '', pharmacyId, weekday, opensAt, closesAt, isDuty: false });
  const manager = new HoursManager({ listAll: async () => [day('a', 2, '09:00', '12:00'), day('a', 2, '17:00', '23:00'), day('b', 2, '09:00', '16:00'), day('c', 1, '20:00', '02:00')] } as never);

  it('lists the pharmacies open at that time in Egypt', async () => {
    expect(await manager.listOpenNow(new Date('2026-12-22T09:00:00Z'))).toEqual(['a', 'b']); // Tuesday 11:00
    expect(await manager.listOpenNow(new Date('2026-12-22T16:00:00Z'))).toEqual(['a']); // Tuesday 18:00
    expect(await manager.listOpenNow(new Date('2026-12-21T23:00:00Z'))).toEqual(['c']); // Tuesday 01:00
  });
});
