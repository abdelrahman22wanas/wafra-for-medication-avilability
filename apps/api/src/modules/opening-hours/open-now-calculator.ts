import { Period, durationMinutes, toMinutes } from './period-validator.js';

const WEEK = 7 * 1440;

/** weekday 0 = Sunday; minutes since midnight. Handles overnight periods that spill into the next day. */
export function isOpenAt(periods: Period[], weekday: number, minutes: number): boolean {
  const now = weekday * 1440 + minutes;
  return periods.some((p) => {
    const start = p.weekday * 1440 + toMinutes(p.opensAt);
    const end = start + durationMinutes(p);
    return (now >= start && now < end) || (now + WEEK >= start && now + WEEK < end);
  });
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Local time in Egypt (pilot area El Alamein). */
export function localParts(at: Date, timeZone = 'Africa/Cairo') {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return {
    weekday: DAYS.indexOf(get('weekday')),
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

export class OpenNowCalculator {
  calculate(periods: Period[], at: Date = new Date()): boolean {
    const { weekday, minutes } = localParts(at);
    return isOpenAt(periods, weekday, minutes);
  }
}
