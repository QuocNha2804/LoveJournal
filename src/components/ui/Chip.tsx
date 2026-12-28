import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  tone?: 'primary' | 'peach' | 'success' | 'muted';
}

export function Chip({
  label,
  selected = false,
  onPress,
  onRemove,
  icon,
  style,
  tone = 'primary',
}: ChipProps) {
  const { colors, fonts, radii } = useTheme();

  const selectedBg =
    tone === 'peach'
      ? colors.peach
      : tone === 'success'
      ? colors.success
      : tone === 'muted'
      ? colors.textSecondary
      : colors.primary;

  const softBg =
    tone === 'peach'
      ? colors.peachSoft
      : tone === 'success'
      ? colors.successSoft
      : tone === 'muted'
      ? colors.bgSecondary
      : colors.primarySoft;

  const fg = selected
    ? colors.white
    : tone === 'peach'
    ? colors.peach
    : tone === 'success'
    ? colors.success
    : tone === 'muted'
    ? colors.textSecondary
    : colors.primaryDark;

  const content = (
    <>
      {icon ? <Ionicons name={icon} size={13} color={fg} style={styles.icon} /> : null}
      <Text style={[styles.label, { color: fg, fontFamily: fonts.semibold }]} numberOfLines={1}>
        {label}
      </Text>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} style={styles.removeBtn}>
          <Ionicons name="close-circle" size={14} color={fg} />
        </Pressable>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.chip,
          {
            backgroundColor: selected ? selectedBg : softBg,
            borderColor: selected ? selectedBg : colors.border,
            borderRadius: radii.full,
            opacity: pressed ? 0.85 : 1,
          },
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <Pressable
      style={[
        styles.chip,
        {
          backgroundColor: selected ? selectedBg : softBg,
          borderColor: selected ? selectedBg : colors.border,
          borderRadius: radii.full,
        },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 12,
  },
  removeBtn: {
    marginLeft: 4,
  },
});
