import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Icon, type IoniconName } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useHabitStore } from '../store/useHabitStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTaskStore } from '../store/useTaskStore';
import { useTheme, type AppTheme, type ThemeMode } from '../theme';
import {
  setGoalThresholdSetting,
  setThemeModeSetting,
} from '../repositories/settingsRepository';
import { clearAllAppData, seedSampleData } from '../utils/devSeed';
import { getToday } from '../utils/date';
import { haptics } from '../utils/haptics';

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

export function SettingsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const mode = useSettingsStore(state => state.themeMode);
  const setMode = useSettingsStore(state => state.setThemeMode);
  const threshold = useSettingsStore(state => state.goalThreshold);
  const setThreshold = useSettingsStore(state => state.setGoalThreshold);
  const [developerMessage, setDeveloperMessage] = useState<string | null>(null);

  const loadTasks = useTaskStore(s => s.loadTasks);
  const loadHabits = useHabitStore(s => s.loadHabits);
  const refreshHistory = useHistoryStore(s => s.refreshHistory);

  const refreshAll = () => {
    const today = getToday();
    loadTasks(today);
    loadHabits(today);
    refreshHistory(today);
  };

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
      'This permanently removes all tasks, habits and habit logs on this device. This cannot be undone.',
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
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
                setThemeModeSetting(option.mode);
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
        subtitle="Percent considered achieved"
      />
      <Card>
        <AppText variant="h3">{threshold}% threshold</AppText>
        <AppText variant="body" tone="secondary" style={styles.thresholdHelp}>
          Weekly, monthly and yearly goals count as Achieved at or above this percent.
        </AppText>
        <View style={styles.thresholdRow}>
          {[60, 70, 80, 90, 100].map(value => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`${value}% goal threshold`}
              accessibilityState={{ selected: threshold === value }}
              onPress={() => {
                haptics.selection();
                setThreshold(value);
                setGoalThresholdSetting(value);
              }}
              style={({ pressed }) => [
                styles.thresholdOption,
                {
                  backgroundColor: threshold === value ? theme.colors.accent : theme.colors.surfaceMuted,
                },
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="labelStrong"
                style={{ color: threshold === value ? theme.colors.onAccent : theme.colors.text }}
              >
                {value}%
              </AppText>
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionHeader
        title="Privacy"
        style={styles.section}
        subtitle="No account, no cloud"
      />
      <Card>
        <View style={styles.privacyRow}>
          <View
            style={[
              styles.privacyIcon,
              { backgroundColor: theme.colors.successSoft },
            ]}
          >
            <Icon
              name="shield-checkmark-outline"
              size={22}
              color={theme.colors.success}
            />
          </View>
          <View style={styles.privacyText}>
            <AppText variant="h3">Private by design</AppText>
            <AppText
              variant="body"
              tone="secondary"
              style={styles.privacyBody}
            >
              Everything you add stays on this device. No login, no server, no
              internet required.
            </AppText>
          </View>
        </View>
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
              <Button label="Seed sample data" icon="flask-outline" onPress={handleSeed} />
              <Button
                label="Clear all data"
                icon="trash-outline"
                variant="secondary"
                onPress={handleClear}
              />
            </View>
            {developerMessage ? (
              <AppText variant="caption" tone="success" style={styles.devMessage}>
                {developerMessage}
              </AppText>
            ) : null}
          </Card>
        </>
      ) : null}

      <AppText
        variant="caption"
        tone="tertiary"
        align="center"
        style={styles.footer}
      >
        ToDo · Offline personal planner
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
    thresholdHelp: {
      marginTop: 4,
    },
    thresholdRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    thresholdOption: {
      flex: 1,
      minHeight: 38,
      borderRadius: theme.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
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
    privacyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    privacyIcon: {
      width: 44,
      height: 44,
      borderRadius: theme.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    privacyText: {
      flex: 1,
    },
    privacyBody: {
      marginTop: 2,
    },
    footer: {
      marginTop: theme.spacing.xxl,
    },
  });
}
