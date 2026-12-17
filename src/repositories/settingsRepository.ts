import { executeSync, queryAll, queryOne } from '../db/database';
import { DEFAULT_GOAL_THRESHOLD } from '../store/useSettingsStore';
import type { ThemeMode } from '../theme';
import type { SettingsKey } from '../types/domain';

const THEME_KEY: SettingsKey = 'theme_mode';
const GOAL_THRESHOLD_KEY: SettingsKey = 'goal_threshold';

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
  const value = getSetting(THEME_KEY);
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

export function setThemeModeSetting(mode: ThemeMode): void {
  setSetting(THEME_KEY, mode);
}

export function getGoalThresholdSetting(): number {
  const raw = getSetting(GOAL_THRESHOLD_KEY);
  const parsed = raw == null ? NaN : Number(raw);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_GOAL_THRESHOLD;
  }
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

export function setGoalThresholdSetting(threshold: number): void {
  const normalized = Math.min(100, Math.max(0, Math.round(threshold)));
  setSetting(GOAL_THRESHOLD_KEY, String(normalized));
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
