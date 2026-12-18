import { NativeModules, Platform } from 'react-native';

interface WidgetRefreshNativeModule {
  refresh?: () => void;
}

const nativeModule = NativeModules.WidgetRefresh as
  | WidgetRefreshNativeModule
  | undefined;

/** Ask the Android AppWidget to re-read SQLite. No-op on iOS/tests. */
export function refreshWidget(): void {
  if (Platform.OS !== 'android' || typeof nativeModule?.refresh !== 'function') {
    return;
  }

  try {
    nativeModule.refresh();
  } catch {
    // A widget refresh failure must never break a local database write.
  }
}
