export interface Period {
  weekday: number; // 0 = Sunday
  opensAt: string; // HH:mm
  closesAt: string; // HH:mm, <= opensAt means overnight
  isDuty: boolean;
}

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const WEEK = 7 * 1440;

export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function durationMinutes(p: Pick<Period, 'opensAt' | 'closesAt'>): number {
  const o = toMinutes(p.opensAt);
  const c = toMinutes(p.closesAt);
  return c > o ? c - o : c + 1440 - o;
}

/** Interval on the week line [start, end), may run past WEEK (wraps into next week). */
function interval(p: Period): [number, number] {
  const start = p.weekday * 1440 + toMinutes(p.opensAt);
  return [start, start + durationMinutes(p)];
}

function overlap(a: [number, number], b: [number, number]): boolean {
  for (const shift of [-WEEK, 0, WEEK]) {
    if (a[0] < b[1] + shift && b[0] + shift < a[1]) return true;
  }
  return false;
}

/** Returns a list of error codes; empty list means valid (15.x period validation). */
export function validatePeriods(periods: Period[]): string[] {
  const errors: string[] = [];
  periods.forEach((p, i) => {
    if (!Number.isInteger(p.weekday) || p.weekday < 0 || p.weekday > 6) errors.push(`period ${i}: INVALID_WEEKDAY`);
    if (!HHMM.test(p.opensAt) || !HHMM.test(p.closesAt)) {
      errors.push(`period ${i}: INVALID_TIME`);
    } else if (p.opensAt === p.closesAt) {
      errors.push(`period ${i}: ZERO_LENGTH`);
    }
  });
  if (errors.length) return errors;

  // Regular hours and duty hours are checked separately: duty hours may sit on top of regular ones.
  for (const duty of [false, true]) {
    const group = periods.filter((p) => p.isDuty === duty);
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        if (overlap(interval(group[i]), interval(group[j]))) {
          errors.push(`${duty ? 'duty' : 'regular'} periods ${i} and ${j}: OVERLAP`);
        }
      }
    }
  }
  return errors;
}
