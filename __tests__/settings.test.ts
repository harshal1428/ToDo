import {
  normalizeGoalThreshold,
  normalizeThemeMode,
  isIsoTimestamp,
} from '../src/utils/settings';

describe('settings validation', () => {
  test('goal threshold is clamped to 50-100 and rounded', () => {
    expect(normalizeGoalThreshold(49)).toBe(50);
    expect(normalizeGoalThreshold(101)).toBe(100);
    expect(normalizeGoalThreshold(87.6)).toBe(88);
    expect(normalizeGoalThreshold('90')).toBe(90);
  });

  test('goal threshold falls back on bad values', () => {
    expect(normalizeGoalThreshold(NaN)).toBe(80);
    expect(normalizeGoalThreshold(undefined)).toBe(80);
    expect(normalizeGoalThreshold('')).toBe(80);
    expect(normalizeGoalThreshold(null, 75)).toBe(75);
  });

  test('theme mode only accepts known values', () => {
    expect(normalizeThemeMode('dark')).toBe('dark');
    expect(normalizeThemeMode('light')).toBe('light');
    expect(normalizeThemeMode('system')).toBe('system');
    expect(normalizeThemeMode('purple')).toBe('system');
  });

  test('ISO timestamps require a UTC date-time string', () => {
    expect(isIsoTimestamp('2026-03-05T10:00:00.000Z')).toBe(true);
    expect(isIsoTimestamp('2026-03-05')).toBe(false);
    expect(isIsoTimestamp('not a date')).toBe(false);
  });
});
