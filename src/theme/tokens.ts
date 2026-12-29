import { Platform, ViewStyle } from 'react-native';

export interface ThemeColors {
  bg: string;
  bgSecondary: string;
  card: string;
  cardSoft: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  peach: string;
  peachSoft: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  success: string;
  successSoft: string;
  star: string;
  white: string;
  overlay: string;
  tabBarBg: string;
  inputBg: string;
}

export const lightColors: ThemeColors = {
  bg: '#FFF5F8',
  bgSecondary: '#FFEAF1',
  card: '#FFFFFF',
  cardSoft: '#FFF9FB',
  primary: '#EC4899',
  primaryDark: '#DB2777',
  primarySoft: '#FCE7F3',
  peach: '#FB923C',
  peachSoft: '#FFEDD5',
  text: '#4A1D34',
  textSecondary: '#835269',
  textMuted: '#B08398',
  border: '#FBCFE8',
  danger: '#E11D48',
  dangerSoft: '#FFE4E6',
  warning: '#F59E0B',
  success: '#10B981',
  successSoft: '#D1FAE5',
  star: '#F59E0B',
  white: '#FFFFFF',
  overlay: 'rgba(74, 29, 52, 0.48)',
  tabBarBg: '#FFFFFF',
  inputBg: '#FFF9FB',
};

export const darkColors: ThemeColors = {
  bg: '#180E14',
  bgSecondary: '#24141E',
  card: '#2B1824',
  cardSoft: '#331D2B',
  primary: '#F472B6',
  primaryDark: '#EC4899',
  primarySoft: '#4A1D34',
  peach: '#FB923C',
  peachSoft: '#432018',
  text: '#FDF2F8',
  textSecondary: '#F9A8D4',
  textMuted: '#C084A5',
  border: '#4D263C',
  danger: '#FB7185',
  dangerSoft: '#4C1D2A',
  warning: '#FBBF24',
  success: '#34D399',
  successSoft: '#16382E',
  star: '#FBBF24',
  white: '#FFFFFF',
  overlay: 'rgba(10, 4, 8, 0.72)',
  tabBarBg: '#22131C',
  inputBg: '#22131C',
};

export const fonts = {
  display: 'DancingScript_700Bold',
  regular: 'Quicksand_400Regular',
  medium: 'Quicksand_500Medium',
  semibold: 'Quicksand_600SemiBold',
  bold: 'Quicksand_700Bold',
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export function getSoftShadow(isDark: boolean, level: 'sm' | 'md' | 'lg' = 'md'): ViewStyle {
  if (Platform.OS === 'web') {
    const alpha = isDark ? 0.38 : 0.12;
    const color = isDark ? `rgba(0, 0, 0, ${alpha})` : `rgba(236, 72, 153, ${alpha})`;
    if (level === 'sm') return { boxShadow: `0px 2px 8px ${color}` } as ViewStyle;
    if (level === 'lg') return { boxShadow: `0px 10px 28px ${color}` } as ViewStyle;
    return { boxShadow: `0px 4px 16px ${color}` } as ViewStyle;
  }

  const opacity = isDark ? 0.32 : level === 'sm' ? 0.08 : level === 'lg' ? 0.16 : 0.12;
  const radius = level === 'sm' ? 6 : level === 'lg' ? 16 : 10;
  const height = level === 'sm' ? 2 : level === 'lg' ? 8 : 4;
  const elevation = level === 'sm' ? 2 : level === 'lg' ? 8 : 4;

  return {
    shadowColor: isDark ? '#000000' : '#EC4899',
    shadowOffset: { width: 0, height },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation,
  };
}
