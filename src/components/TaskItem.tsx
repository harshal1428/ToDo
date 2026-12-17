import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useTheme } from '../theme';
import type { Task } from '../types/domain';
import { formatPeriodLabel } from '../utils/date';
import { AppText } from './AppText';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onPress: (task: Task) => void;
  onDelete: (id: string) => void;
}

function DeleteAction({ onPress }: { onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <View style={styles.deleteActionWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete task"
        onPress={onPress}
        style={[styles.deleteAction, { backgroundColor: theme.colors.danger }]}
      >
        <Icon name="trash-outline" size={20} color={theme.colors.textInverse} />
        <AppText variant="caption" style={{ color: theme.colors.textInverse }}>
          Delete
        </AppText>
      </Pressable>
    </View>
  );
}

export function TaskItem({ task, onToggle, onPress, onDelete }: TaskItemProps) {
  const { theme } = useTheme();
  const done = task.doneAt !== null;

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(140)}
      layout={LinearTransition.duration(180)}
    >
      <ReanimatedSwipeable
        friction={2}
        overshootRight={false}
        rightThreshold={40}
        renderRightActions={() => <DeleteAction onPress={() => onDelete(task.id)} />}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit task ${task.title}`}
          onPress={() => onPress(task)}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
            pressed && { backgroundColor: theme.colors.surfaceMuted },
          ]}
        >
          <Checkbox
            checked={done}
            onToggle={() => onToggle(task.id)}
            accessibilityLabel={done ? `Mark ${task.title} as not done` : `Mark ${task.title} as done`}
          />
          <View style={styles.content}>
            <AppText
              variant="bodyStrong"
              numberOfLines={2}
              style={[
                styles.title,
                done && styles.doneTitle,
                done && { color: theme.colors.textTertiary },
              ]}
            >
              {task.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {formatPeriodLabel(task.type, task.startDate, task.endDate)}
            </AppText>
          </View>
          <Icon name="chevron-forward" size={18} color={theme.colors.textTertiary} />
        </Pressable>
      </ReanimatedSwipeable>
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
  deleteActionWrap: {
    width: 88,
    marginLeft: 8,
  },
  deleteAction: {
    flex: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});
