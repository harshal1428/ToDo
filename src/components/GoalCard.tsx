import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import type { GoalSummary } from '../utils/goals';
import { statusText } from '../utils/goals';
import { AppText } from './AppText';
import { Card } from './Card';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

interface GoalCardProps {
  title: string;
  subtitle: string;
  summary: GoalSummary;
  threshold: number;
  onPress?: () => void;
}

export function GoalCard({ title, subtitle, summary, threshold }: GoalCardProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const status = statusText(summary.status);
  const tone =
    summary.status === 'achieved'
      ? theme.colors.success
      : summary.status === 'missed'
        ? theme.colors.danger
        : theme.colors.accent;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <AppText variant="h3">{title}</AppText>
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
        </View>
        <View style={[styles.badge, { backgroundColor: `${tone}22` }]}>
          <Icon
            name={
              summary.status === 'achieved'
                ? 'checkmark-circle'
                : summary.status === 'missed'
                  ? 'close-circle'
                  : 'time-outline'
            }
            size={13}
            color={tone}
          />
          <AppText variant="caption" style={{ color: tone }}>
            {status}
          </AppText>
        </View>
      </View>

      <View style={styles.progressRow}>
        <AppText variant="display">{summary.percent}%</AppText>
        <AppText variant="body" tone="secondary">
          {summary.label} · goal {threshold}%
        </AppText>
      </View>
      <ProgressBar percent={summary.percent} />
      {summary.total === 0 ? (
        <AppText variant="caption" tone="tertiary" style={styles.emptyNote}>
          No goals set for {title.toLowerCase()}.
        </AppText>
      ) : null}
    </Card>
  );
}

function createStyles(_theme: ReturnType<typeof useTheme>['theme']) {
  return StyleSheet.create({
    card: { marginBottom: 12 },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 8,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
    },
    progressRow: {
      marginTop: 14,
      marginBottom: 10,
    },
    emptyNote: {
      marginTop: 8,
    },
  });
}
