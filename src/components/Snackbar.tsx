import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useTheme } from '../theme';
import { AppText } from './AppText';

interface SnackbarProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  durationMs?: number;
}

export function Snackbar({
  visible,
  message,
  actionLabel,
  onAction,
  onDismiss,
  durationMs = 3500,
}: SnackbarProps) {
  const { theme } = useTheme();

  useEffect(() => {
    if (!visible || !onDismiss) {
      return;
    }
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, onDismiss, durationMs, message]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(160)}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.text,
          shadowColor: theme.colors.text,
        },
        theme.shadow.floating,
      ]}
    >
      <View style={styles.messageWrap}>
        <AppText variant="label" style={{ color: theme.colors.background }} numberOfLines={2}>
          {message}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={styles.action}
        >
          <AppText variant="labelStrong" style={{ color: theme.colors.accent }}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageWrap: {
    flex: 1,
    paddingRight: 12,
  },
  action: {
    paddingVertical: 6,
    paddingLeft: 4,
  },
});
