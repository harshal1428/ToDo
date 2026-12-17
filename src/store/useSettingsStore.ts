import { create } from 'zustand';
import { isDatabaseOpen } from '../db/database';
import {
  getGoalThresholdSetting,
  getThemeModeSetting,
  setGoalThresholdSetting,
  setThemeModeSetting,
} from '../repositories/settingsRepository';
import type { ThemeMode } from '../theme/tokens';
import {
  DEFAULT_GOAL_THRESHOLD,
  normalizeGoalThreshold,
  normalizeThemeMode,
} from '../utils/settings';

export { DEFAULT_GOAL_THRESHOLD };

interface SettingsState {
  themeMode: ThemeMode;
  goalThreshold: number;
  hydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setGoalThreshold: (threshold: number) => void;
  hydrate: (settings: { themeMode: ThemeMode; goalThreshold: number }) => void;
  rehydrateFromDatabase: () => void;
}

/**
 * Settings start with safe defaults. `bootstrapApp()` hydrates them from SQLite
 * before the first React render, so there is no flash of the wrong theme.
 */
export const useSettingsStore = create<SettingsState>()(set => ({
  themeMode: 'system',
  goalThreshold: DEFAULT_GOAL_THRESHOLD,
  hydrated: false,

  setThemeMode: mode => {
    const next = normalizeThemeMode(mode);
    set({ themeMode: next, hydrated: true });
    if (isDatabaseOpen()) {
      setThemeModeSetting(next);
    }
  },

  setGoalThreshold: threshold => {
    const next = normalizeGoalThreshold(threshold);
    set({ goalThreshold: next, hydrated: true });
    if (isDatabaseOpen()) {
      setGoalThresholdSetting(next);
    }
  },

  hydrate: ({ themeMode, goalThreshold }) =>
    set({
      themeMode: normalizeThemeMode(themeMode),
      goalThreshold: normalizeGoalThreshold(goalThreshold),
      hydrated: true,
    }),

  rehydrateFromDatabase: () =>
    set({
      themeMode: getThemeModeSetting(),
      goalThreshold: getGoalThresholdSetting(),
      hydrated: true,
    }),
}));
