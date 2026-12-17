import { create } from 'zustand';
import type { ThemeMode } from '../theme/tokens';

interface SettingsState {
  themeMode: ThemeMode;
  goalThreshold: number;
  hydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setGoalThreshold: (threshold: number) => void;
  hydrate: (settings: { themeMode: ThemeMode; goalThreshold: number }) => void;
}

export const DEFAULT_GOAL_THRESHOLD = 80;

/**
 * Settings are held in memory until the database boots, then hydrated from
 * SQLite on launch. The Settings screen persists changes back to the DB.
 */
export const useSettingsStore = create<SettingsState>()(set => ({
  themeMode: 'system',
  goalThreshold: DEFAULT_GOAL_THRESHOLD,
  hydrated: false,
  setThemeMode: themeMode => set({ themeMode }),
  setGoalThreshold: goalThreshold =>
    set({ goalThreshold: Math.min(100, Math.max(0, Math.round(goalThreshold))) }),
  hydrate: ({ themeMode, goalThreshold }) =>
    set({
      themeMode,
      goalThreshold: Math.min(100, Math.max(0, Math.round(goalThreshold))),
      hydrated: true,
    }),
}));
