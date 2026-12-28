import React from 'react';
import { StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

export function useResponsiveColumns(): {
  columns: number;
  width: number;
  isDesktop: boolean;
  isTablet: boolean;
  isMobile: boolean;
} {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const isTablet = width >= 640 && width < 960;
  const isMobile = width < 640;
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  return { columns, width, isDesktop, isTablet, isMobile };
}

interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}

export function ResponsiveContainer({
  children,
  style,
  maxWidth = 1080,
}: ResponsiveContainerProps) {
  const { width } = useWindowDimensions();
  const paddingHorizontal = width >= 768 ? 24 : 16;

  return (
    <View style={[styles.outer, { paddingHorizontal }]}>
      <View style={[styles.inner, { maxWidth }, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
  },
  inner: {
    width: '100%',
  },
});
