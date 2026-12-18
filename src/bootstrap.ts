import { initDatabase } from './db/database';
import { refreshWidget } from './native/widgetRefresh';
import {
  getGoalThresholdSetting,
  getThemeModeSetting,
} from './repositories/settingsRepository';
import { useSettingsStore } from './store/useSettingsStore';

let bootstrapped = false;

export function bootstrapApp(): void {
  if (bootstrapped) {
    return;
  }

  initDatabase();

  const themeMode = getThemeModeSetting();
  const goalThreshold = getGoalThresholdSetting();
  useSettingsStore.getState().hydrate({ themeMode, goalThreshold });

  bootstrapped = true;

  // Covers the case where a widget was added before the app was ever opened.
  refreshWidget();
}

export function isBootstrapped(): boolean {
  return bootstrapped;
}

/** For tests only. */
export function resetBootstrapForTests(): void {
  bootstrapped = false;
}
