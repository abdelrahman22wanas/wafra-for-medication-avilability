const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' });
const hour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' });

/** The calendar day in Egypt, as YYYY-MM-DD. */
export const cairoDay = (at: Date) => day.format(at);

/** Midnight in Egypt at the start of a YYYY-MM-DD day (UTC+2, or UTC+3 in summer). */
export function cairoDayStart(ymd: string, addDays = 0): Date {
  const utcMidnight = Date.parse(`${ymd}T00:00:00Z`) + addDays * 86_400_000;
  return new Date(utcMidnight - Number(hour.format(utcMidnight)) * 3_600_000);
}
