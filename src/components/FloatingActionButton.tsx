import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { haptics } from '../utils/haptics';
import { Icon } from './Icon';

interface FloatingActionButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
}

export function FloatingActionButton({
  onPress,
  accessibilityLabel,
}: FloatingActionButtonProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.colors.accent,
          shadowColor: theme.colors.accent,
        },
        theme.shadow.floating,
        pressed && styles.pressed,
      ]}
    >
      <Icon name="add" size={28} color={theme.colors.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.92,
  },
});
