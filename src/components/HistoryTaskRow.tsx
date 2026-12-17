import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../theme';
import type { Task } from '../types/domain';
import { formatDisplayDate } from '../utils/date';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface HistoryTaskRowProps {
  task: Task;
  onCopy: (task: Task) => void;
}

export function HistoryTaskRow({ task, onCopy }: HistoryTaskRowProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const done = task.doneAt !== null;
  const completedDate = done ? formatDisplayDate(task.doneAt!.slice(0, 10)) : null;

  return (
    <Animated.View entering={FadeIn.duration(180)}>
      <View style={styles.row}>
        <View style={styles.main}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {task.title}
          </AppText>
          <View style={styles.metaRow}>
            <View style={[styles.chip, { backgroundColor: theme.colors.accentSoft }]}>
              <AppText variant="caption" style={{ color: theme.colors.accent }}>
                {task.type}
              </AppText>
            </View>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: done ? theme.colors.successSoft : theme.colors.dangerSoft,
                },
              ]}
            >
              <Icon
                name={done ? 'checkmark-circle' : 'close-circle'}
                size={13}
                color={done ? theme.colors.success : theme.colors.danger}
              />
              <AppText
                variant="caption"
                style={{ color: done ? theme.colors.success : theme.colors.danger }}
              >
                {done ? `Done${completedDate ? ` · ${completedDate}` : ''}` : 'Missed'}
              </AppText>
            </View>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Copy ${task.title} to today`}
          hitSlop={8}
          onPress={() => onCopy(task)}
          style={({ pressed }) => [
            styles.copyButton,
            { borderColor: theme.colors.borderStrong },
            pressed && { backgroundColor: theme.colors.surfaceMuted },
          ]}
        >
          <Icon name="copy-outline" size={16} color={theme.colors.accent} />
          <AppText variant="caption" style={{ color: theme.colors.accent }}>
            Copy to today
          </AppText>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 76,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    main: {
      flex: 1,
      gap: 8,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    copyButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: StyleSheet.hairlineWidth,
    },
  });
}
