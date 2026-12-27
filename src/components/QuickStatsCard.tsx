import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { getSoftShadow } from '@/theme/tokens';
import { Card } from './ui/Card';
import { FadeInView, ScalePressable } from './ui/FadeInView';
import { useResponsiveColumns } from './ui/ResponsiveContainer';

interface StatTileProps {
  label: string;
  value: number;
  totalForBar: number;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  bgColor: string;
  delay: number;
  onPress: () => void;
}

function AnimatedStatTile({
  label,
  value,
  totalForBar,
  icon,
  accentColor,
  bgColor,
  delay,
  onPress,
}: StatTileProps) {
  const { colors, fonts, isDark, radii } = useTheme();
  const [displayValue, setDisplayValue] = useState(0);
  const [countAnim] = useState(() => new Animated.Value(0));
  const [barAnim] = useState(() => new Animated.Value(0));
  const [bobAnim] = useState(() => new Animated.Value(0));

  const targetBarPct =
    value <= 0 ? 0 : Math.max(18, Math.min(100, Math.round((value / Math.max(totalForBar, 1)) * 100)));

  useEffect(() => {
    const listenerId = countAnim.addListener(({ value: v }) => {
      setDisplayValue(Math.round(v));
    });
    countAnim.setValue(0);
    const anim = Animated.timing(countAnim, {
      toValue: value,
      duration: 650,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      anim.stop();
      countAnim.removeListener(listenerId);
    };
  }, [countAnim, value, delay]);

  useEffect(() => {
    barAnim.setValue(0);
    const anim = Animated.timing(barAnim, {
      toValue: targetBarPct,
      duration: 750,
      delay: delay + 100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [barAnim, targetBarPct, delay]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bobAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(bobAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bobAnim, delay]);

  const iconTranslateY = bobAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2.5],
  });

  const barWidth = barAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.tileOuter}>
      <FadeInView delay={delay} offsetY={12}>
        <ScalePressable onPress={onPress} activeScale={0.95}>
          <View
            style={[
              styles.tile,
              {
                backgroundColor: bgColor,
                borderColor: colors.border,
                borderRadius: radii.md,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.bubble,
                { backgroundColor: accentColor },
              ]}
            />

            <View style={styles.tileTopRow}>
              <Animated.View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: colors.card,
                    transform: [{ translateY: iconTranslateY }],
                  },
                  getSoftShadow(isDark, 'sm'),
                ]}
              >
                <Ionicons name={icon} size={17} color={accentColor} />
              </Animated.View>
              <Ionicons name="chevron-forward" size={14} color={accentColor} style={styles.chevron} />
            </View>

            <View style={styles.tileNumbers}>
              <Text style={[styles.statNum, { color: accentColor, fontFamily: fonts.bold }]}>
                {displayValue}
              </Text>
              <Text
                style={[styles.statLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>

            <View style={[styles.miniTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.75)' }]}>
              <Animated.View
                style={[
                  styles.miniFill,
                  {
                    width: barWidth,
                    backgroundColor: accentColor,
                  },
                ]}
              />
            </View>
          </View>
        </ScalePressable>
      </FadeInView>
    </View>
  );
}

export function QuickStatsCard() {
  const { foods, places, notes } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();
  const { isMobile } = useResponsiveColumns();
  const router = useRouter();

  const stats = useMemo(() => {
    const favorites =
      foods.filter((f) => f.isFavorite).length + places.filter((p) => p.isFavorite).length;
    const wishlist =
      foods.filter((f) => f.isWishlist).length + places.filter((p) => p.isWishlist).length;
    const totalMemories = foods.length + places.length + notes.length;
    const maxRef = Math.max(foods.length, places.length, favorites, wishlist, 1);
    const byCat = {
      food: places.filter((p) => p.category === 'food').length,
      cafe: places.filter((p) => p.category === 'cafe').length,
      fun: places.filter((p) => p.category === 'fun').length,
    };
    return { favorites, wishlist, totalMemories, maxRef, byCat };
  }, [foods, places, notes]);

  const tiles: StatTileProps[] = [
    {
      label: t.home.statFoods,
      value: foods.length,
      totalForBar: stats.maxRef,
      icon: 'restaurant-outline',
      accentColor: colors.primaryDark,
      bgColor: colors.primarySoft,
      delay: 0,
      onPress: () => router.push('/(tabs)/foods'),
    },
    {
      label: t.home.statPlaces,
      value: places.length,
      totalForBar: stats.maxRef,
      icon: 'location-outline',
      accentColor: colors.peach,
      bgColor: colors.peachSoft,
      delay: 110,
      onPress: () => router.push('/(tabs)/places'),
    },
    {
      label: t.home.statFavorites,
      value: stats.favorites,
      totalForBar: stats.maxRef,
      icon: 'heart-outline',
      accentColor: colors.danger,
      bgColor: colors.dangerSoft,
      delay: 220,
      onPress: () => router.push('/search'),
    },
    {
      label: t.home.statWishlist,
      value: stats.wishlist,
      totalForBar: stats.maxRef,
      icon: 'sparkles-outline',
      accentColor: colors.primary,
      bgColor: colors.bgSecondary,
      delay: 330,
      onPress: () => router.push('/search'),
    },
  ];

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          {t.home.quickStats}
        </Text>
        <View style={[styles.totalPill, { backgroundColor: colors.primarySoft, borderRadius: radii.full }]}>
          <Ionicons name="heart" size={12} color={colors.primary} />
          <Text style={[styles.totalText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
            {stats.totalMemories}
          </Text>
        </View>
      </View>

      {isMobile ? (
        <View style={styles.rowsWrap}>
          <View style={styles.row}>
            <AnimatedStatTile {...tiles[0]} />
            <AnimatedStatTile {...tiles[1]} />
          </View>
          <View style={styles.row}>
            <AnimatedStatTile {...tiles[2]} />
            <AnimatedStatTile {...tiles[3]} />
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          {tiles.map((tile) => (
            <AnimatedStatTile key={tile.label} {...tile} />
          ))}
        </View>
      )}

      {places.length > 0 ? (
        <View
          style={[
            styles.footerBar,
            {
              backgroundColor: colors.cardSoft,
              borderColor: colors.border,
              borderRadius: radii.full,
            },
          ]}
        >
          <Text style={[styles.footerText, { color: colors.textSecondary, fontFamily: fonts.semibold }]} numberOfLines={1}>
            🍽️ {t.places.categories.food}: {stats.byCat.food}  ·  ☕ {t.places.categories.cafe}: {stats.byCat.cafe}  ·  🎡 {t.places.categories.fun}: {stats.byCat.fun}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
  },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 11,
  },
  totalText: {
    fontSize: 12,
  },
  rowsWrap: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  tileOuter: {
    flex: 1,
  },
  tile: {
    padding: 14,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    gap: 10,
  },
  bubble: {
    position: 'absolute',
    top: -18,
    right: -18,
    width: 64,
    height: 64,
    borderRadius: 32,
    opacity: 0.12,
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    opacity: 0.65,
  },
  tileNumbers: {
    gap: 2,
  },
  statNum: {
    fontSize: 28,
    lineHeight: 32,
  },
  statLabel: {
    fontSize: 12,
  },
  miniTrack: {
    height: 5,
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: 999,
  },
  footerBar: {
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
  },
});
