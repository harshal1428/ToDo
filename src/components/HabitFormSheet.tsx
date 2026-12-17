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
import { AppText } from './AppText';
import { Button } from './Button';
import { TextField } from './TextField';

interface HabitFormSheetProps {
  visible: boolean;
  mode: 'add' | 'edit';
  initialTitle?: string;
  onClose: () => void;
  onSubmit: (title: string) => void;
}

export function HabitFormSheet({
  visible,
  mode,
  initialTitle = '',
  onClose,
  onSubmit,
}: HabitFormSheetProps) {
  const { theme } = useTheme();
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setTitle(initialTitle);
      setError(null);
    }
  }, [visible, initialTitle]);

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Habit name cannot be empty.');
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: theme.colors.borderStrong }]} />
          </View>
          <AppText variant="h2" style={styles.title}>
            {mode === 'add' ? 'Add habit' : 'Rename habit'}
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.subtitle}>
            {mode === 'add'
              ? 'A habit appears every day with a fresh checkbox.'
              : 'Change the name. Your past completion logs stay intact.'}
          </AppText>
          <View style={styles.field}>
            <TextField
              label="Habit name"
              value={title}
              onChangeText={value => {
                setTitle(value);
                if (error) setError(null);
              }}
              placeholder="e.g. Read for 20 minutes"
              error={error}
              autoFocus
              onSubmitEditing={handleSubmit}
            />
          </View>
          <View style={styles.actions}>
            <Button label="Cancel" variant="secondary" onPress={onClose} style={styles.actionButton} />
            <Button
              label={mode === 'add' ? 'Add habit' : 'Save'}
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
  keyboard: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 8,
  },
  handleRow: { alignItems: 'center', paddingVertical: 8 },
  handle: { width: 42, height: 4, borderRadius: 2 },
  title: { marginTop: 4 },
  subtitle: { marginTop: 6, marginBottom: 18 },
  field: { marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  actionButton: { flex: 1 },
});
