export type TaskPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface PeriodRange {
  startDate: string;
  endDate: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function isValidDateString(value: string): boolean {
  if (!DATE_RE.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/** Formats a Date using local calendar fields as YYYY-MM-DD. */
export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parses a YYYY-MM-DD string into a local-midnight Date. */
export function parseLocalDate(dateString: string): string extends never ? never : Date {
  if (!isValidDateString(dateString)) {
    throw new Error(`Invalid local date string: "${dateString}"`);
  }
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Returns today as a local YYYY-MM-DD string. */
export function getToday(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function addDays(dateString: string, days: number): string {
  const date = parseLocalDate(dateString);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function compareDateStrings(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

export function isDateInRange(date: string, startDate: string, endDate: string): boolean {
  return compareDateStrings(startDate, date) <= 0 && compareDateStrings(date, endDate) <= 0;
}

export function isPeriodActive(
  startDate: string,
  endDate: string,
  today: string = getToday(),
): boolean {
  return isDateInRange(today, startDate, endDate);
}

export function isPeriodHistory(endDate: string, today: string = getToday()): boolean {
  return compareDateStrings(endDate, today) < 0;
}

export function getStartOfWeek(dateString: string): string {
  const date = parseLocalDate(dateString);
  // JS: 0=Sun..6=Sat. Convert to Monday=0..Sunday=6.
  const mondayBased = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayBased);
  return formatLocalDate(date);
}

export function getEndOfWeek(dateString: string): string {
  return addDays(getStartOfWeek(dateString), 6);
}

export function getStartOfMonth(dateString: string): string {
  const date = parseLocalDate(dateString);
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth(), 1));
}

export function getEndOfMonth(dateString: string): string {
  const date = parseLocalDate(dateString);
  // Day 0 of next month is the last day of current month.
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function getStartOfYear(dateString: string): string {
  const date = parseLocalDate(dateString);
  return formatLocalDate(new Date(date.getFullYear(), 0, 1));
}

export function getEndOfYear(dateString: string): string {
  const date = parseLocalDate(dateString);
  return formatLocalDate(new Date(date.getFullYear(), 11, 31));
}

export function getPeriodRange(period: TaskPeriod, dateString: string): PeriodRange {
  switch (period) {
    case 'daily':
      return { startDate: dateString, endDate: dateString };
    case 'weekly':
      return {
        startDate: getStartOfWeek(dateString),
        endDate: getEndOfWeek(dateString),
      };
    case 'monthly':
      return {
        startDate: getStartOfMonth(dateString),
        endDate: getEndOfMonth(dateString),
      };
    case 'yearly':
      return {
        startDate: getStartOfYear(dateString),
        endDate: getEndOfYear(dateString),
      };
  }
}

export function getNextDay(dateString: string): string {
  return addDays(dateString, 1);
}

export function getPreviousDay(dateString: string): string {
  return addDays(dateString, -1);
}

export function getDaysBetween(startDate: string, endDate: string): number {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  // Round to handle DST transitions if they ever leak in (we use local midnight).
  return Math.round((end.getTime() - start.getTime()) / msPerDay);
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  if (value >= 100) {
    return 100;
  }
  return Math.round(value);
}

export function calculatePercent(done: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return clampPercent((done / total) * 100);
}

export function formatDisplayDate(dateString: string): string {
  const date = parseLocalDate(dateString);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatPeriodLabel(period: TaskPeriod, startDate: string, endDate: string): string {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);

  switch (period) {
    case 'daily':
      return start.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    case 'weekly': {
      const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
      const sameYear = start.getFullYear() === end.getFullYear();
      const startLabel = start.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        ...(sameYear ? {} : { year: 'numeric' }),
      });
      const endLabel = end.toLocaleDateString(undefined, {
        month: sameMonth ? undefined : 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return `Week of ${startLabel} – ${endLabel}`;
    }
    case 'monthly':
      return start.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      });
    case 'yearly':
      return String(start.getFullYear());
  }
}

export function getMonthKey(dateString: string): string {
  return dateString.slice(0, 7);
}

export function getYearKey(dateString: string): string {
  return dateString.slice(0, 4);
}

export function getWeekKey(dateString: string): string {
  // Keyed by week start (Monday) so it is stable for grouping.
  return getStartOfWeek(dateString);
}

/**
 * Returns recent completed week ranges ending with the week containing anchorDate.
 * Useful for the "last 8 weeks" chart.
 */
export function getRecentWeekRanges(anchorDate: string, count: number): PeriodRange[] {
  const ranges: PeriodRange[] = [];
  let currentStart = getStartOfWeek(anchorDate);
  for (let i = 0; i < count; i += 1) {
    const startDate = currentStart;
    const endDate = addDays(startDate, 6);
    ranges.unshift({ startDate, endDate });
    currentStart = addDays(startDate, -7);
  }
  return ranges;
}
