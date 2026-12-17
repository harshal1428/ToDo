import { executeSync, queryAll, queryOne } from '../db/database';
import type { ThemeMode } from '../theme';
import type { SettingsKey } from '../types/domain';
import {
  GOAL_THRESHOLD_SETTING_KEY,
  THEME_SETTING_KEY,
  normalizeGoalThreshold,
  normalizeThemeMode,
} from '../utils/settings';

export { GOAL_THRESHOLD_SETTING_KEY, THEME_SETTING_KEY };

function getSetting(key: SettingsKey): string | undefined {
  const row = queryOne<{ value: string }>(
    'SELECT value FROM settings WHERE key = ? LIMIT 1',
    [key],
  );
  return row?.value;
}

function setSetting(key: SettingsKey, value: string): void {
  executeSync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

export function getThemeModeSetting(): ThemeMode {
  return normalizeThemeMode(getSetting(THEME_SETTING_KEY));
}

export function setThemeModeSetting(mode: ThemeMode): void {
  setSetting(THEME_SETTING_KEY, normalizeThemeMode(mode));
}

export function getGoalThresholdSetting(): number {
  return normalizeGoalThreshold(getSetting(GOAL_THRESHOLD_SETTING_KEY));
}

export function setGoalThresholdSetting(threshold: number): void {
  setSetting(
    GOAL_THRESHOLD_SETTING_KEY,
    String(normalizeGoalThreshold(threshold)),
  );
}

export function getAllSettings(): Record<string, string> {
  const rows = queryAll<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.key] = row.value;
  }
  return out;
}
