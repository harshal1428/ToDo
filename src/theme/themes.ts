import type { ViewStyle } from 'react-native';
import {
  fontSize,
  fontWeight,
  iconSize,
  radius,
  spacing,
  type ResolvedThemeMode,
} from './tokens';

export interface ThemeColors {
  /** Screen background. */
  background: string;
  /** Cards, sheets and bars. */
  surface: string;
  /** Secondary fills such as inputs and chips. */
  surfaceMuted: string;
  /** Stronger fill for selected chips / pressed states. */
  surfaceStrong: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  ringTrack: string;
  overlay: string;
  /** Two-stop gradient used by hero cards, rings and charts. */
  gradient: readonly [string, string];
}

export interface AppTheme {
  mode: ResolvedThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  iconSize: typeof iconSize;
  shadow: {
    card: ViewStyle;
    floating: ViewStyle;
  };
}

const lightColors: ThemeColors = {
  background: '#F4F5FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F0F1F7',
  surfaceStrong: '#E7E9F2',
  border: '#E6E8F0',
  borderStrong: '#D6D9E6',
  text: '#151827',
  textSecondary: '#5D6377',
  textTertiary: '#969CAF',
  textInverse: '#FFFFFF',
  accent: '#5B5FEF',
  accentStrong: '#4649D8',
  accentSoft: '#ECEDFE',
  onAccent: '#FFFFFF',
  success: '#168A4C',
  successSoft: '#E5F7ED',
  warning: '#B46A05',
  warningSoft: '#FDF1DF',
  danger: '#CE3A3A',
  dangerSoft: '#FBEAEA',
  ringTrack: '#E8EAF3',
  overlay: 'rgba(12, 16, 32, 0.45)',
  gradient: ['#5B5FEF', '#8B5CF6'],
};

const darkColors: ThemeColors = {
  background: '#0B0D14',
  surface: '#151925',
  surfaceMuted: '#1D2232',
  surfaceStrong: '#262C40',
  border: '#242A3B',
  borderStrong: '#323A52',
  text: '#F1F3FA',
  textSecondary: '#A2A9BD',
  textTertiary: '#6E768B',
  textInverse: '#0B0D14',
  accent: '#818CF8',
  accentStrong: '#A5AEFF',
  accentSoft: 'rgba(129, 140, 248, 0.16)',
  onAccent: '#0B0D14',
  success: '#4ADE80',
  successSoft: 'rgba(74, 222, 128, 0.14)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.14)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.14)',
  ringTrack: '#242A3B',
  overlay: 'rgba(0, 0, 0, 0.6)',
  gradient: ['#6366F1', '#9333EA'],
};

const base = {
  spacing,
  radius,
  fontSize,
  fontWeight,
  iconSize,
} as const;

export const lightTheme: AppTheme = {
  mode: 'light',
  isDark: false,
  colors: lightColors,
  ...base,
  shadow: {
    card: {
      shadowColor: '#12162E',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
      elevation: 2,
    },
    floating: {
      shadowColor: '#12162E',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 26,
      elevation: 10,
    },
  },
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  isDark: true,
  colors: darkColors,
  ...base,
  shadow: {
    card: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 2,
    },
    floating: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.45,
      shadowRadius: 26,
      elevation: 10,
    },
  },
};
