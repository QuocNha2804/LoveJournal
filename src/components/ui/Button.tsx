import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { getSoftShadow } from '@/theme/tokens';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  fullWidth?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
  fullWidth = false,
}: ButtonProps) {
  const { colors, fonts, isDark, radii } = useTheme();

  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondary'
      ? colors.primarySoft
      : variant === 'danger'
      ? colors.danger
      : 'transparent';

  const fg =
    variant === 'primary' || variant === 'danger'
      ? colors.white
      : variant === 'secondary'
      ? colors.primaryDark
      : variant === 'outline'
      ? colors.primary
      : colors.textSecondary;

  const borderColor = variant === 'outline' ? colors.primary : 'transparent';
  const paddingV = size === 'sm' ? 8 : size === 'lg' ? 15 : 11;
  const paddingH = size === 'sm' ? 12 : size === 'lg' ? 18 : 16;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 15 : 14;
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 20 : 17;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderRadius: radii.full,
          paddingVertical: paddingV,
          paddingHorizontal: paddingH,
          opacity: disabled ? 0.55 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        variant === 'primary' ? getSoftShadow(isDark, 'sm') : undefined,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={iconSize} color={fg} style={styles.icon} /> : null}
          <Text
            style={[
              {
                color: fg,
                fontFamily: fonts.bold,
                fontSize,
                textAlign: 'center',
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 6,
  },
});
