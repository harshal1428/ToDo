import React, { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme, type AppTheme } from '../theme';
import type { IoniconName } from '../components/Icon';
import { Icon } from '../components/Icon';
import { AppText } from '../components/AppText';
import { haptics } from '../utils/haptics';

interface TabMeta {
  label: string;
  icon: IoniconName;
  activeIcon: IoniconName;
}

const TAB_META: Record<string, TabMeta> = {
  Home: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  Tasks: {
    label: 'Tasks',
    icon: 'checkmark-circle-outline',
    activeIcon: 'checkmark-circle',
  },
  History: { label: 'History', icon: 'time-outline', activeIcon: 'time' },
  Goals: { label: 'Goals', icon: 'trophy-outline', activeIcon: 'trophy' },
  Settings: {
    label: 'Settings',
    icon: 'settings-outline',
    activeIcon: 'settings',
  },
};

const FALLBACK_META: TabMeta = {
  label: 'Tab',
  icon: 'ellipse-outline',
  activeIcon: 'ellipse',
};

export function AppTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(theme, insets.bottom),
    [theme, insets.bottom],
  );

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.bar,
          theme.shadow.floating,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name] ?? FALLBACK_META;
          const isFocused = state.index === index;
          const options = descriptors[route.key]?.options;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              haptics.selection();
              navigation.navigate(route.name as never);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              focused={isFocused}
              label={meta.label}
              icon={meta.icon}
              activeIcon={meta.activeIcon}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityLabel={
                typeof options?.tabBarAccessibilityLabel === 'string'
                  ? options.tabBarAccessibilityLabel
                  : undefined
              }
            />
          );
        })}
      </View>
    </View>
  );
}

interface TabItemProps {
  focused: boolean;
  label: string;
  icon: IoniconName;
  activeIcon: IoniconName;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel?: string;
}

function TabItem({
  focused,
  label,
  icon,
  activeIcon,
  onPress,
  onLongPress,
  accessibilityLabel,
}: TabItemProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme, 0), [theme]);
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(focused ? 1 : 0, {
      damping: 16,
      stiffness: 220,
      mass: 0.6,
    });
  }, [focused, progress]);

  const animatedIcon = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + progress.value * 0.1 }],
    opacity: 0.72 + progress.value * 0.28,
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={focused ? { selected: true } : {}}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.item,
        pressed && styles.itemPressed,
      ]}
    >
      <Animated.View
        style={[
          styles.iconWrap,
          focused && { backgroundColor: theme.colors.accentSoft },
          animatedIcon,
        ]}
      >
        <Icon
          name={focused ? activeIcon : icon}
          size={21}
          color={focused ? theme.colors.accent : theme.colors.textTertiary}
        />
      </Animated.View>
      <AppText
        variant="caption"
        tone={focused ? 'accent' : 'tertiary'}
        style={[
          styles.label,
          focused ? { fontWeight: theme.fontWeight.bold } : null,
        ]}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function createStyles(theme: AppTheme, bottomInset: number) {
  return StyleSheet.create({
    wrapper: {
      paddingHorizontal: 14,
      paddingTop: 8,
      paddingBottom: Math.max(bottomInset, 10),
      backgroundColor: theme.colors.background,
    },
    bar: {
      height: 64,
      borderRadius: theme.radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 56,
    },
    itemPressed: {
      opacity: 0.75,
    },
    iconWrap: {
      width: 46,
      height: 30,
      borderRadius: theme.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      marginTop: 2,
    },
  });
}
