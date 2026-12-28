import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { getSoftShadow } from '@/theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  soft?: boolean;
  shadowLevel?: 'sm' | 'md' | 'lg' | 'none';
}

export function Card({ children, style, soft = false, shadowLevel = 'md' }: CardProps) {
  const { colors, isDark, radii } = useTheme();
  const shadow = shadowLevel === 'none' ? undefined : getSoftShadow(isDark, shadowLevel);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: soft ? colors.cardSoft : colors.card,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
        shadow,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 16,
  },
});
