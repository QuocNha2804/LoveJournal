import React from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';

interface DateInputProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  placeholder?: string;
}

export function DateInput({
  label,
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
}: DateInputProps) {
  const { colors, fonts, radii, isDark } = useTheme();

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.inputBg,
            borderColor: colors.border,
            borderRadius: radii.md,
          },
        ]}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.primary} style={styles.icon} />
        {Platform.OS === 'web' ? (
          React.createElement('input', {
            type: 'date',
            value: value || '',
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
            style: {
              flex: 1,
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              color: colors.text,
              fontFamily: 'Quicksand, sans-serif',
              fontSize: 14,
              padding: '10px 0',
              width: '100%',
              colorScheme: isDark ? 'dark' : 'light',
            },
          })
        ) : (
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.nativeInput,
              {
                color: colors.text,
                fontFamily: fonts.medium,
              },
            ]}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  icon: {
    marginRight: 8,
  },
  nativeInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 10,
  },
});
