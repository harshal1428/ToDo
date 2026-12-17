import React, { useMemo, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  SafeAreaView,
  type Edge,
} from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { AppText } from './AppText';

export interface ScreenProps {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  /** Wrap the body in a ScrollView. Defaults to true. */
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  headerStyle?: StyleProp<ViewStyle>;
  edges?: readonly Edge[];
}

export function Screen({
  title,
  subtitle,
  headerRight,
  children,
  scroll = true,
  contentContainerStyle,
  headerStyle,
  edges = ['top'],
}: ScreenProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      {title ? (
        <View style={[styles.header, headerStyle]}>
          <View style={styles.headerText}>
            <AppText variant="h1" numberOfLines={1}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="label" tone="secondary" style={styles.subtitle}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </View>
      ) : null}

      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, contentContainerStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

function createStyles(theme: {
  spacing: { sm: number; xl: number };
}) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 6,
    },
    headerText: {
      flex: 1,
      paddingRight: 12,
    },
    subtitle: {
      marginTop: 4,
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingTop: 4,
    },
    body: {
      flex: 1,
      paddingHorizontal: theme.spacing.xl,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.sm,
      paddingBottom: 32,
    },
  });
}
