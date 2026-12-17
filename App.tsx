/**
 * ToDo — offline personal planner.
 *
 * @format
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { bootstrapApp } from './src/bootstrap';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/theme';
import { AppText } from './src/components/AppText';

// Boot before React renders so settings hydration cannot cause a theme flash.
let startupError: string | null = null;
try {
  bootstrapApp();
} catch (error) {
  startupError = error instanceof Error ? error.message : 'Unknown startup error';
  console.error('Failed to bootstrap app', error);
}

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          {startupError ? <StartupError message={startupError} /> : <RootNavigator />}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function StartupError({ message }: { message: string }) {
  return (
    <View style={styles.center}>
      <AppText variant="h2" align="center">Could not open local database</AppText>
      <AppText variant="body" tone="secondary" align="center" style={styles.errorBody}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorBody: {
    marginTop: 8,
  },
});

export default App;
