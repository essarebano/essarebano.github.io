// The hour each period starts, in local time.
const periods = [
  [5, 'morning'],
  [12, 'day'],
  [17, 'sunset'],
  [20, 'night'],
] as const;
export type Period = (typeof periods)[number][1];
export const isPeriod = (value: unknown): value is Period =>
  periods.some(([, name]) => name === value);

export function timeOfDay(now: Date): Period {
  const hour = now.getHours();
  return periods.filter(([start]) => hour >= start).at(-1)?.[1] ?? 'night';
}

export const isDarkPeriod = (period: Period) =>
  period === 'sunset' || period === 'night';

/** Dark after sunset, like the login screen. */
export const isDark = (now: Date) => isDarkPeriod(timeOfDay(now));

/** The next time the period changes. */
export function nextPeriod(now: Date) {
  const start = periods.find(([start]) => start > now.getHours())?.[0];
  const next = new Date(now);
  if (start === undefined) next.setDate(now.getDate() + 1);
  next.setHours(start ?? periods[0][0], 0, 0, 0);
  return next;
}
