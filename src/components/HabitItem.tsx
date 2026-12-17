import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useTheme } from '../theme';
import type { Habit } from '../types/domain';
import { AppText } from './AppText';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';

interface HabitItemProps {
  habit: Habit;
  completed: boolean;
  onToggle: (habitId: string) => void;
  onEdit: (habit: Habit) => void;
  onArchive: (habitId: string) => void;
}

export function HabitItem({ habit, completed, onToggle, onEdit, onArchive }: HabitItemProps) {
  const { theme } = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(140)}
      layout={LinearTransition.duration(180)}
    >
      <View
        style={[
          styles.row,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Checkbox
          checked={completed}
          onToggle={() => onToggle(habit.id)}
          accessibilityLabel={completed ? `Mark ${habit.title} as not done today` : `Mark ${habit.title} as done today`}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit habit ${habit.title}`}
          onPress={() => onEdit(habit)}
          style={styles.content}
        >
          <AppText
            variant="bodyStrong"
            numberOfLines={2}
            style={[
              styles.title,
              completed && styles.doneTitle,
              completed && { color: theme.colors.textTertiary },
            ]}
          >
            {habit.title}
          </AppText>
          <AppText variant="caption" tone="secondary">
            Daily habit
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove habit ${habit.title}`}
          hitSlop={8}
          onPress={() => onArchive(habit.id)}
          style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}
        >
          <Icon name="trash-outline" size={18} color={theme.colors.danger} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  content: {
    flex: 1,
  },
  title: {
    marginBottom: 2,
  },
  doneTitle: {
    textDecorationLine: 'line-through',
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
