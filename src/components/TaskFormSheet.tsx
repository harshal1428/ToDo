import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useTheme } from '../theme';
import type { TaskPeriod } from '../types/domain';
import { AppText } from './AppText';
import { Button } from './Button';
import { SegmentedControl } from './SegmentedControl';
import { TextField } from './TextField';

interface TaskFormSheetProps {
  visible: boolean;
  mode: 'add' | 'edit';
  initialTitle?: string;
  initialPeriod?: TaskPeriod;
  onClose: () => void;
  onSubmit: (payload: { title: string; period: TaskPeriod }) => void;
}

const PERIOD_OPTIONS: Array<{ label: string; value: TaskPeriod }> = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
  { label: 'Yearly', value: 'yearly' },
];

export function TaskFormSheet({
  visible,
  mode,
  initialTitle = '',
  initialPeriod = 'daily',
  onClose,
  onSubmit,
}: TaskFormSheetProps) {
  const { theme } = useTheme();
  const [title, setTitle] = useState(initialTitle);
  const [period, setPeriod] = useState<TaskPeriod>(initialPeriod);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setTitle(initialTitle);
      setPeriod(initialPeriod);
      setError(null);
    }
  }, [visible, initialTitle, initialPeriod]);

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Title cannot be empty.');
      return;
    }
    onSubmit({ title: trimmed, period });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: theme.colors.borderStrong }]} />
          </View>

          <AppText variant="h2" style={styles.title}>
            {mode === 'add' ? 'Add task' : 'Edit task'}
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.subtitle}>
            {mode === 'add'
              ? 'Choose a period. The task stays active until that period ends.'
              : 'Update the title or move this task to a different period.'}
          </AppText>

          <View style={styles.field}>
            <TextField
              label="Title"
              value={title}
              onChangeText={value => {
                setTitle(value);
                if (error) {
                  setError(null);
                }
              }}
              placeholder="What do you want to get done?"
              error={error}
              autoFocus
              onSubmitEditing={handleSubmit}
            />
          </View>

          <View style={styles.field}>
            <AppText variant="label" tone="secondary" style={styles.label}>
              Period
            </AppText>
            <SegmentedControl
              options={PERIOD_OPTIONS}
              value={period}
              onChange={setPeriod}
            />
          </View>

          <View style={styles.actions}>
            <Button
              label="Cancel"
              variant="secondary"
              onPress={onClose}
              style={styles.actionButton}
            />
            <Button
              label={mode === 'add' ? 'Add task' : 'Save'}
              onPress={handleSubmit}
              style={styles.actionButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 8,
  },
  handleRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
  },
  title: {
    marginTop: 4,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 18,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    marginLeft: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
  },
});
