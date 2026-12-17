import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { useTheme, type AppTheme } from '../theme';

function greetingForHour(hour: number): string {
  if (hour < 5) {
    return 'Good night';
  }
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 18) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function HomeScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Screen title={greeting} subtitle={dateLabel}>
      <Card tone="accent" elevated={false} style={styles.hero}>
        <View style={styles.heroText}>
          <AppText variant="overline" tone="accent">
            Today
          </AppText>
          <AppText variant="h2" style={styles.heroTitle}>
            Let&apos;s make it count.
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.heroBody}>
            Your tasks, habits and daily progress will come together here.
          </AppText>
        </View>
        <View
          style={[
            styles.heroIcon,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Icon
            name="sparkles-outline"
            size={24}
            color={theme.colors.accent}
          />
        </View>
      </Card>

      <SectionHeader
        title="Today's habits"
        subtitle="Build momentum, one day at a time"
        style={styles.section}
      />
      <EmptyState
        compact
        icon="repeat-outline"
        title="No habits yet"
        message="Create a daily habit and it will appear here every morning."
      />

      <SectionHeader
        title="Today's tasks"
        subtitle="What matters most right now"
        style={styles.section}
      />
      <EmptyState
        compact
        icon="checkmark-done-outline"
        title="Nothing on the list"
        message="Add a task for today, this week, this month or this year."
      />
    </Screen>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    hero: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
    },
    heroText: {
      flex: 1,
    },
    heroTitle: {
      marginTop: theme.spacing.sm,
    },
    heroBody: {
      marginTop: theme.spacing.xs,
      maxWidth: 250,
    },
    heroIcon: {
      width: 48,
      height: 48,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      alignItems: 'center',
      justifyContent: 'center',
    },
    section: {
      marginTop: theme.spacing.xxl,
    },
  });
}
