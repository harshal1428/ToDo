/**
 * ToDo — offline personal planner.
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { bootstrapApp } from './src/bootstrap';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ThemeProvider, useTheme } from './src/theme';
import { AppText } from './src/components/AppText';

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <BootstrappedApp />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function BootstrappedApp() {
  const { theme } = useTheme();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      bootstrapApp();
      setReady(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown startup error';
      console.error('Failed to bootstrap app', err);
      setError(message);
    }
  }, []);

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}> 
        <AppText variant="h2" align="center">Could not open local database</AppText>
        <AppText variant="body" tone="secondary" align="center" style={styles.errorBody}>
          {error}
        </AppText>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}> 
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  return <RootNavigator />;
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
