import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { Icon, type IoniconName } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTheme, type AppTheme, type ThemeMode } from '../theme';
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

  return (
    <Screen title="Settings" subtitle="Make the app yours">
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

      <AppText
        variant="caption"
        tone="tertiary"
        align="center"
        style={styles.footer}
      >
        ToDo · Offline personal planner
      </AppText>
    </Screen>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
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
