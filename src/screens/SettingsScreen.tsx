import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon, type IoniconName } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useGoalsStore } from '../store/useGoalsStore';
import { useHabitStore } from '../store/useHabitStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '../store/useTaskStore';
import { useTheme, type AppTheme, type ThemeMode } from '../theme';
import { createBackup, type ImportMode } from '../repositories/backupRepository';
import {
  importBackupFromJson,
} from '../services/backupService';
import {
  pickBackupFile,
  readBackupFile,
  shareBackupFile,
} from '../services/fileTransfer';
import { APP_NAME, APP_VERSION } from '../utils/appInfo';
import {
  describeBackup,
  parseBackupJson,
} from '../utils/backupValidation';
import { clearAllAppData, seedSampleData } from '../utils/devSeed';
import { getToday } from '../utils/date';
import { haptics } from '../utils/haptics';
import {
  MAX_GOAL_THRESHOLD,
  MIN_GOAL_THRESHOLD,
} from '../utils/settings';

interface ThemeOption {
  mode: ThemeMode;
  label: string;
  icon: IoniconName;
}

const THEME_OPTIONS: ThemeOption[] = [
  { mode: 'light', label: 'Light', icon: 'sunny-outline' },
  { mode: 'dark', label: 'Dark', icon: 'moon-outline' },
  { mode: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

const THRESHOLD_PRESETS = [50, 60, 70, 80, 90, 100];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function SettingsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const mode = useSettingsStore(state => state.themeMode);
  const setMode = useSettingsStore(state => state.setThemeMode);
  const threshold = useSettingsStore(state => state.goalThreshold);
  const setThreshold = useSettingsStore(state => state.setGoalThreshold);

  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [developerMessage, setDeveloperMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const loadTasks = useTaskStore(s => s.loadTasks);
  const loadHabits = useHabitStore(s => s.loadHabits);
  const refreshHistory = useHistoryStore(s => s.refreshHistory);

  const refreshAll = useCallback(() => {
    const today = getToday();
    loadTasks(today);
    loadHabits(today);
    refreshHistory(today);
    useGoalsStore.getState().refresh(useSettingsStore.getState().goalThreshold);
  }, [loadTasks, loadHabits, refreshHistory]);

  const applyImport = useCallback(
    (json: string, modeToApply: ImportMode) => {
      try {
        const backup = importBackupFromJson(json, modeToApply);
        useSettingsStore.getState().rehydrateFromDatabase();
        refreshAll();
        setDataMessage(
          `${modeToApply === 'replace' ? 'Restored' : 'Merged'} backup: ${describeBackup(backup)}.`,
        );
      } catch (error) {
        Alert.alert('Restore failed', errorMessage(error));
      }
    },
    [refreshAll],
  );

  const handleExport = useCallback(async () => {
    setBusy('export');
    setDataMessage(null);
    try {
      await shareBackupFile(createBackup());
      setDataMessage('Backup file is ready to share or save.');
    } catch (error) {
      Alert.alert('Export failed', errorMessage(error));
    } finally {
      setBusy(null);
    }
  }, []);

  const handleImport = useCallback(async () => {
    setBusy('import');
    setDataMessage(null);
    try {
      const path = await pickBackupFile();
      if (!path) {
        setBusy(null);
        return;
      }

      const json = await readBackupFile(path);
      const backup = parseBackupJson(json);
      Alert.alert(
        'Restore this backup?',
        `${describeBackup(backup)}. Choose Replace all to restore exactly, or Merge to keep newer items.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Merge', onPress: () => applyImport(json, 'merge') },
          {
            text: 'Replace all',
            style: 'destructive',
            onPress: () => applyImport(json, 'replace'),
          },
        ],
      );
    } catch (error) {
      Alert.alert('Invalid backup', errorMessage(error));
    } finally {
      setBusy(null);
    }
  }, [applyImport]);

  const handleSeed = () => {
    const result = seedSampleData();
    refreshAll();
    setDeveloperMessage(
      result.tasks > 0
        ? `Seeded ${result.tasks} tasks and ${result.habitLogs} habit logs.`
        : 'Seeding is only available in development builds.',
    );
  };

  const handleClear = () => {
    Alert.alert(
      'Clear all data?',
      'This permanently removes all tasks, habits and habit logs on this device. Settings are kept. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear everything',
          style: 'destructive',
          onPress: () => {
            clearAllAppData();
            refreshAll();
            setDeveloperMessage('All tasks, habits and habit logs cleared.');
          },
        },
      ],
    );
  };

  return (
    <Screen title="Settings" subtitle="Make the app yours" scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <SectionHeader
          title="Appearance"
          subtitle="Follow your device or pick a theme"
        />
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map(option => {
            const selected = mode === option.mode;
            return (
              <Pressable
                key={option.mode}
                accessibilityRole="radio"
                accessibilityLabel={`${option.label} theme`}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.selection();
                  setMode(option.mode);
                }}
                style={({ pressed }) => [
                  styles.themeOption,
                  {
                    backgroundColor: selected
                      ? theme.colors.accentSoft
                      : theme.colors.surface,
                    borderColor: selected
                      ? theme.colors.accent
                      : theme.colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Icon
                  name={option.icon}
                  size={22}
                  color={
                    selected ? theme.colors.accent : theme.colors.textSecondary
                  }
                />
                <AppText
                  variant="labelStrong"
                  tone={selected ? 'accent' : 'secondary'}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <SectionHeader
          title="Goals"
          style={styles.section}
          subtitle="Whole numbers from 50% to 100%"
        />
        <Card>
          <View style={styles.thresholdStepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease goal threshold"
              disabled={threshold <= MIN_GOAL_THRESHOLD}
              onPress={() => setThreshold(threshold - 1)}
              style={({ pressed }) => [
                styles.stepperButton,
                threshold <= MIN_GOAL_THRESHOLD && styles.stepperDisabled,
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="h3">−</AppText>
            </Pressable>
            <AppText variant="display" align="center">
              {threshold}%
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase goal threshold"
              disabled={threshold >= MAX_GOAL_THRESHOLD}
              onPress={() => setThreshold(threshold + 1)}
              style={({ pressed }) => [
                styles.stepperButton,
                threshold >= MAX_GOAL_THRESHOLD && styles.stepperDisabled,
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="h3">+</AppText>
            </Pressable>
          </View>
          <AppText
            variant="body"
            tone="secondary"
            align="center"
            style={styles.thresholdHelp}
          >
            Weekly, monthly and yearly goals count as Achieved at or above this percent.
          </AppText>
          <View style={styles.thresholdRow}>
            {THRESHOLD_PRESETS.map(value => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`${value}% goal threshold`}
                accessibilityState={{ selected: threshold === value }}
                onPress={() => setThreshold(value)}
                style={({ pressed }) => [
                  styles.thresholdOption,
                  {
                    backgroundColor:
                      threshold === value
                        ? theme.colors.accent
                        : theme.colors.surfaceMuted,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  variant="labelStrong"
                  style={{
                    color:
                      threshold === value
                        ? theme.colors.onAccent
                        : theme.colors.text,
                  }}
                >
                  {value}%
                </AppText>
              </Pressable>
            ))}
          </View>
        </Card>

        <SectionHeader
          title="Data"
          style={styles.section}
          subtitle="Offline backups you control"
        />
        <Card>
          <AppText variant="body" tone="secondary">
            Export creates one JSON file with tasks, habits, habit logs and settings.
            Import validates it before changing anything.
          </AppText>
          <View style={styles.dataButtons}>
            <Button
              label={busy === 'export' ? 'Preparing…' : 'Back up my data'}
              icon="share-outline"
              onPress={handleExport}
              disabled={busy !== null}
            />
            <Button
              label={busy === 'import' ? 'Reading file…' : 'Restore from backup'}
              icon="download-outline"
              variant="secondary"
              onPress={handleImport}
              disabled={busy !== null}
            />
          </View>
          {dataMessage ? (
            <AppText variant="caption" tone="success" style={styles.dataMessage}>
              {dataMessage}
            </AppText>
          ) : null}
        </Card>

        {typeof __DEV__ !== 'undefined' && __DEV__ ? (
          <>
            <SectionHeader
              title="Developer"
              style={styles.section}
              subtitle="Visible only in debug builds"
            />
            <Card>
              <AppText variant="body" tone="secondary">
                Insert ~10 weeks of past tasks and varied habit logs for testing History and Goals.
              </AppText>
              <View style={styles.devButtons}>
                <Button
                  label="Seed sample data"
                  icon="flask-outline"
                  onPress={handleSeed}
                />
                <Button
                  label="Clear all data"
                  icon="trash-outline"
                  variant="secondary"
                  onPress={handleClear}
                />
              </View>
              {developerMessage ? (
                <AppText
                  variant="caption"
                  tone="success"
                  style={styles.devMessage}
                >
                  {developerMessage}
                </AppText>
              ) : null}
            </Card>
          </>
        ) : null}

        <SectionHeader
          title="About"
          style={styles.section}
          subtitle="Private by design"
        />
        <Card>
          <View style={styles.aboutRow}>
            <View
              style={[
                styles.aboutIcon,
                { backgroundColor: theme.colors.successSoft },
              ]}
            >
              <Icon
                name="shield-checkmark-outline"
                size={22}
                color={theme.colors.success}
              />
            </View>
            <View style={styles.aboutText}>
              <AppText variant="h3">{APP_NAME}</AppText>
              <AppText variant="body" tone="secondary" style={styles.aboutBody}>
                Version {APP_VERSION} · Offline personal planner. No login, no
                server, no internet required.
              </AppText>
            </View>
          </View>
        </Card>

        <AppText
          variant="caption"
          tone="tertiary"
          align="center"
          style={styles.footer}
        >
          {APP_NAME} · Your data stays on this device
        </AppText>
      </ScrollView>
    </Screen>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    scrollContent: {
      paddingBottom: 32,
    },
    themeRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    themeOption: {
      flex: 1,
      minHeight: 82,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    pressed: {
      opacity: 0.8,
      transform: [{ scale: 0.985 }],
    },
    section: {
      marginTop: theme.spacing.xxl,
    },
    thresholdStepper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
    },
    stepperButton: {
      width: 42,
      height: 42,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceMuted,
    },
    stepperDisabled: {
      opacity: 0.4,
    },
    thresholdHelp: {
      marginTop: theme.spacing.sm,
    },
    thresholdRow: {
      flexDirection: 'row',
      gap: theme.spacing.xs,
      marginTop: theme.spacing.md,
    },
    thresholdOption: {
      flex: 1,
      minHeight: 38,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dataButtons: {
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    dataMessage: {
      marginTop: theme.spacing.sm,
    },
    devButtons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    devMessage: {
      marginTop: theme.spacing.sm,
    },
    aboutRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    aboutIcon: {
      width: 44,
      height: 44,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    aboutText: {
      flex: 1,
    },
    aboutBody: {
      marginTop: 2,
    },
    footer: {
      marginTop: theme.spacing.xxl,
    },
  });
}
