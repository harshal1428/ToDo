import {
  addDays,
  calculatePercent,
  compareDateStrings,
  formatLocalDate,
  getEndOfMonth,
  getEndOfWeek,
  getEndOfYear,
  getNextDay,
  getPeriodRange,
  getPreviousDay,
  getRecentWeekRanges,
  getStartOfMonth,
  getStartOfWeek,
  getStartOfYear,
  getToday,
  isPeriodActive,
  isPeriodHistory,
  parseLocalDate,
} from '../src/utils/date';

describe('date utils', () => {
  test('formats and parses local YYYY-MM-DD dates', () => {
    const date = new Date(2026, 2, 5); // March 5, 2026 (local)
    expect(formatLocalDate(date)).toBe('2026-03-05');
    const parsed = parseLocalDate('2026-03-05');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(2);
    expect(parsed.getDate()).toBe(5);
  });

  test('getToday uses the provided clock', () => {
    expect(getToday(new Date(2026, 11, 17, 23, 59, 59))).toBe('2026-12-17');
  });

  test('adds and compares days', () => {
    expect(addDays('2026-03-05', 1)).toBe('2026-03-06');
    expect(addDays('2026-03-05', -1)).toBe('2026-03-04');
    expect(getNextDay('2026-12-31')).toBe('2027-01-01');
    expect(getPreviousDay('2027-01-01')).toBe('2026-12-31');
    expect(compareDateStrings('2026-03-05', '2026-03-06')).toBe(-1);
    expect(compareDateStrings('2026-03-06', '2026-03-05')).toBe(1);
    expect(compareDateStrings('2026-03-05', '2026-03-05')).toBe(0);
  });

  test('week range uses Monday-Sunday and handles week crossing months', () => {
    // Wed Mar 5, 2025 is in a week that crosses Feb/Mar: Mon Mar 3 - Sun Mar 9? Wait.
    // 2025-03-05 is a Wednesday. Monday of that week is 2025-03-03, Sunday is 2025-03-09.
    expect(getStartOfWeek('2025-03-05')).toBe('2025-03-03');
    expect(getEndOfWeek('2025-03-05')).toBe('2025-03-09');

    // Week crossing month boundary: 2026-03-30 is a Monday.
    expect(getStartOfWeek('2026-04-01')).toBe('2026-03-30'); // Wed Apr 1, week starts Mon Mar 30
    expect(getEndOfWeek('2026-04-01')).toBe('2026-04-05');

    // Sunday belongs to the same Monday-start week.
    expect(getStartOfWeek('2026-04-05')).toBe('2026-03-30');
    expect(getEndOfWeek('2026-04-05')).toBe('2026-04-05');
  });

  test('week range handles year change', () => {
    // 2026-01-01 is a Thursday. The week (Mon-Sun) is 2025-12-29 to 2026-01-04.
    expect(getStartOfWeek('2026-01-01')).toBe('2025-12-29');
    expect(getEndOfWeek('2026-01-01')).toBe('2026-01-04');

    // 2025-12-31 is a Wednesday, same week.
    expect(getStartOfWeek('2025-12-31')).toBe('2025-12-29');
    expect(getEndOfWeek('2025-12-31')).toBe('2026-01-04');
  });

  test('month range handles different month lengths and leap years', () => {
    expect(getStartOfMonth('2026-02-17')).toBe('2026-02-01');
    expect(getEndOfMonth('2026-02-17')).toBe('2026-02-28');

    // Leap year
    expect(getStartOfMonth('2024-02-29')).toBe('2024-02-01');
    expect(getEndOfMonth('2024-02-10')).toBe('2024-02-29');

    // 30-day month
    expect(getEndOfMonth('2026-04-02')).toBe('2026-04-30');

    // 31-day month
    expect(getEndOfMonth('2026-01-15')).toBe('2026-01-31');
  });

  test('year range handles year boundaries and leap year dates', () => {
    expect(getStartOfYear('2024-02-29')).toBe('2024-01-01');
    expect(getEndOfYear('2024-02-29')).toBe('2024-12-31');
    expect(getStartOfYear('2026-12-17')).toBe('2026-01-01');
    expect(getEndOfYear('2026-12-17')).toBe('2026-12-31');
  });

  test('builds period ranges for daily/weekly/monthly/yearly', () => {
    expect(getPeriodRange('daily', '2026-12-17')).toEqual({
      startDate: '2026-12-17',
      endDate: '2026-12-17',
    });

    expect(getPeriodRange('weekly', '2026-01-01')).toEqual({
      startDate: '2025-12-29',
      endDate: '2026-01-04',
    });

    expect(getPeriodRange('monthly', '2024-02-29')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });

    expect(getPeriodRange('yearly', '2026-06-10')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    });
  });

  test('detects active vs history periods', () => {
    expect(isPeriodActive('2026-12-01', '2026-12-31', '2026-12-17')).toBe(true);
    expect(isPeriodActive('2026-12-01', '2026-12-31', '2026-11-30')).toBe(false);
    expect(isPeriodActive('2026-12-01', '2026-12-31', '2027-01-01')).toBe(false);

    expect(isPeriodHistory('2026-12-16', '2026-12-17')).toBe(true);
    expect(isPeriodHistory('2026-12-17', '2026-12-17')).toBe(false);
    expect(isPeriodHistory('2026-12-18', '2026-12-17')).toBe(false);
  });

  test('returns recent week ranges ending at anchor week', () => {
    const ranges = getRecentWeekRanges('2026-01-01', 3);
    expect(ranges).toEqual([
      { startDate: '2025-12-15', endDate: '2025-12-21' },
      { startDate: '2025-12-22', endDate: '2025-12-28' },
      { startDate: '2025-12-29', endDate: '2026-01-04' },
    ]);
  });

  test('calculates percent safely', () => {
    expect(calculatePercent(0, 0)).toBe(0);
    expect(calculatePercent(1, 2)).toBe(50);
    expect(calculatePercent(2, 3)).toBe(67);
    expect(calculatePercent(5, 4)).toBe(100);
  });
});
