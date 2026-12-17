import type { ThemeMode } from '../theme/tokens';

export const DEFAULT_GOAL_THRESHOLD = 80;
export const MIN_GOAL_THRESHOLD = 50;
export const MAX_GOAL_THRESHOLD = 100;

export const THEME_SETTING_KEY = 'theme_mode';
export const GOAL_THRESHOLD_SETTING_KEY = 'goal_threshold';

/**
 * Goal thresholds are whole percentages between 50 and 100. Anything else
 * falls back to a safe value instead of crashing the Goals calculations.
 */
export function normalizeGoalThreshold(value: unknown, fallback = DEFAULT_GOAL_THRESHOLD): number {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return fallback;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return fallback;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }

  return Math.min(
    MAX_GOAL_THRESHOLD,
    Math.max(MIN_GOAL_THRESHOLD, Math.round(numeric)),
  );
}

export function normalizeThemeMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
    ? value
    : 'system';
}

export function isIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)
    && !Number.isNaN(Date.parse(value));
}
