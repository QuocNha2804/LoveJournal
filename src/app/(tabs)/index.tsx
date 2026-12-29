import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { FoodItem, PlaceItem } from '@/types/journal';
import { formatDateVN } from '@/utils/dateLove';
import { CoupleHeader } from '@/components/CoupleHeader';
import { DiaryNoteModal } from '@/components/DiaryNoteModal';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { FoodFormModal } from '@/components/FoodFormModal';
import { MilestoneCard } from '@/components/MilestoneCard';
import { PlaceDetailModal } from '@/components/PlaceDetailModal';
import { PlaceFormModal } from '@/components/PlaceFormModal';
import { QuickStatsCard } from '@/components/QuickStatsCard';
import { RandomPickerModal } from '@/components/RandomPickerModal';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { FadeInView, ScalePressable } from '@/components/ui/FadeInView';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';
import { getSoftShadow } from '@/theme/tokens';

function FloatingDiceBadge() {
  const { colors } = useTheme();
  const [floatAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  const rotate = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-6deg', '6deg', '-6deg'],
  });

  return (
    <Animated.View
      style={[
        styles.diceBadge,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          transform: [{ translateY }, { rotate }],
        },
      ]}
    >
      <Text style={styles.diceEmoji}>🎲</Text>
    </Animated.View>
  );
}

function QuickActionTile({
  label,
  icon,
  iconBg,
  iconColor,
  delay,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  delay: number;
  onPress: () => void;
}) {
  const { colors, fonts, isDark, radii } = useTheme();
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bob, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bob, delay]);

  const translateY = bob.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3.5],
  });

  const scale = bob.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  return (
    <View style={styles.quickCol}>
      <ScalePressable onPress={onPress} activeScale={0.94}>
        <View
          style={[
            styles.quickBtn,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radii.md,
            },
            getSoftShadow(isDark, 'sm'),
          ]}
        >
          <Animated.View
            style={[
              styles.quickIcon,
              {
                backgroundColor: iconBg,
                transform: [{ translateY }, { scale }],
              },
            ]}
          >
            <Ionicons name={icon} size={18} color={iconColor} />
          </Animated.View>
          <Text
            style={[styles.quickLabel, { color: colors.text, fontFamily: fonts.bold, textAlign: 'center' }]}
          >
            {label}
          </Text>
        </View>
      </ScalePressable>
    </View>
  );
}

export default function HomeScreen() {
  const { foods, places, notes } = useJournal();
  const { colors, fonts, isDark, radii, toggleTheme } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const [randomOpen, setRandomOpen] = useState(false);
  const [foodFormOpen, setFoodFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);

  const [placeFormOpen, setPlaceFormOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);

  const [noteFormOpen, setNoteFormOpen] = useState(false);

  const wishlistItems = useMemo(() => {
    const list: (
      | { kind: 'food'; item: FoodItem }
      | { kind: 'place'; item: PlaceItem }
    )[] = [];
    foods.filter((f) => f.isWishlist).forEach((item) => list.push({ kind: 'food', item }));
    places.filter((p) => p.isWishlist).forEach((item) => list.push({ kind: 'place', item }));
    return list.slice(0, 6);
  }, [foods, places]);

  const recentItems = useMemo(() => {
    type RecentEntry =
      | { kind: 'food'; id: string; title: string; date: string; image?: string; raw: FoodItem }
      | { kind: 'place'; id: string; title: string; date: string; image?: string; raw: PlaceItem }
      | { kind: 'note'; id: string; title: string; date: string; image?: string; mood: string };

    const all: RecentEntry[] = [
      ...foods.map((f) => ({
        kind: 'food' as const,
        id: f.id,
        title: f.name,
        date: f.date || f.createdAt.slice(0, 10),
        image: f.image,
        raw: f,
      })),
      ...places.map((p) => ({
        kind: 'place' as const,
        id: p.id,
        title: p.name,
        date: p.visitDate || p.createdAt.slice(0, 10),
        image: p.image,
        raw: p,
      })),
      ...notes.map((n) => ({
        kind: 'note' as const,
        id: n.id,
        title: n.title,
        date: n.date,
        image: n.image,
        mood: n.mood,
      })),
    ];
    return all.sort((a, b) => (b.date > a.date ? 1 : -1)).slice(0, 5);
  }, [foods, places, notes]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer style={styles.container}>
          <FadeInView delay={0}>
            <View style={styles.topUtilityRow}>
              <Pressable
                onPress={() => router.push('/search')}
                style={({ pressed }) => [
                  styles.searchBar,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: radii.full,
                    opacity: pressed ? 0.85 : 1,
                  },
                  getSoftShadow(isDark, 'sm'),
                ]}
              >
                <Ionicons name="search" size={18} color={colors.primary} />
                <Text
                  style={[styles.searchPlaceholder, { color: colors.textMuted, fontFamily: fonts.medium }]}
                  numberOfLines={1}
                >
                  {t.home.searchPlaceholder}
                </Text>
              </Pressable>
              <Pressable
                onPress={toggleTheme}
                accessibilityLabel="Toggle theme"
                style={({ pressed }) => [
                  styles.themeBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: radii.full,
                    opacity: pressed ? 0.8 : 1,
                  },
                  getSoftShadow(isDark, 'sm'),
                ]}
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={19}
                  color={colors.primaryDark}
                />
              </Pressable>
            </View>
          </FadeInView>

          <FadeInView delay={80}>
            <CoupleHeader onEditPress={() => router.push('/(tabs)/settings')} />
          </FadeInView>

          <FadeInView delay={160}>
            <ScalePressable onPress={() => setRandomOpen(true)}>
              <View
                style={[
                  styles.randomCard,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.border,
                    borderRadius: radii.lg,
                  },
                  getSoftShadow(isDark, 'sm'),
                ]}
              >
                <View style={styles.randomTopRow}>
                  <FloatingDiceBadge />
                  <View style={styles.randomTextCol}>
                    <Text
                      style={[styles.randomTitle, { color: colors.text, fontFamily: fonts.bold }]}
                    >
                      {t.home.randomTitle}
                    </Text>
                    <Text
                      style={[styles.randomSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}
                    >
                      {t.home.randomSubtitle}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.randomPill,
                    { backgroundColor: colors.primary, borderRadius: radii.full },
                  ]}
                >
                  <Text
                    style={[styles.randomPillText, { color: colors.white, fontFamily: fonts.bold }]}
                    numberOfLines={1}
                  >
                    {t.home.randomAction}
                  </Text>
                </View>
              </View>
            </ScalePressable>
          </FadeInView>

          <FadeInView delay={220}>
            <View style={styles.quickAddRow}>
              <QuickActionTile
                label={t.home.addFood}
                icon="restaurant"
                iconBg={colors.primarySoft}
                iconColor={colors.primaryDark}
                delay={0}
                onPress={() => {
                  setEditingFood(null);
                  setFoodFormOpen(true);
                }}
              />
              <QuickActionTile
                label={t.home.addPlace}
                icon="location"
                iconBg={colors.peachSoft}
                iconColor={colors.peach}
                delay={450}
                onPress={() => {
                  setEditingPlace(null);
                  setPlaceFormOpen(true);
                }}
              />
              <QuickActionTile
                label={t.home.addNote}
                icon="create"
                iconBg={colors.successSoft}
                iconColor={colors.success}
                delay={900}
                onPress={() => setNoteFormOpen(true)}
              />
            </View>
          </FadeInView>

          <FadeInView delay={280}>
            <MilestoneCard />
          </FadeInView>

          <FadeInView delay={340}>
            <QuickStatsCard />
          </FadeInView>

          {wishlistItems.length > 0 ? (
            <FadeInView delay={400}>
              <Card style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Text
                    style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold, flex: 1 }]}
                  >
                    {t.home.wishlistPeek}
                  </Text>
                  <Pressable onPress={() => router.push('/search')} style={styles.viewAllBtn}>
                    <Text
                      style={[styles.viewAll, { color: colors.primaryDark, fontFamily: fonts.bold }]}
                    >
                      {t.home.viewAll}
                    </Text>
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wishStrip}>
                  {wishlistItems.map((entry) => (
                    <ScalePressable
                      key={`${entry.kind}_${entry.item.id}`}
                      onPress={() => {
                        if (entry.kind === 'food') setSelectedFood(entry.item);
                        else setSelectedPlace(entry.item);
                      }}
                    >
                      <View
                        style={[
                          styles.wishCard,
                          { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md },
                        ]}
                      >
                        <Text style={styles.wishEmoji}>{entry.kind === 'food' ? '🍜' : '📍'}</Text>
                        <Text style={[styles.wishName, { color: colors.text, fontFamily: fonts.bold }]} numberOfLines={2}>
                          {entry.item.name}
                        </Text>
                        <Chip label={t.common.wishlist} tone="peach" />
                      </View>
                    </ScalePressable>
                  ))}
                </ScrollView>
              </Card>
            </FadeInView>
          ) : null}

          <FadeInView delay={460}>
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold, flex: 1 }]}
                >
                  {t.home.recentMemories}
                </Text>
                <Pressable onPress={() => router.push('/(tabs)/timeline')} style={styles.viewAllBtn}>
                  <Text
                    style={[styles.viewAll, { color: colors.primaryDark, fontFamily: fonts.bold }]}
                  >
                    {t.home.viewAll}
                  </Text>
                </Pressable>
              </View>
              {recentItems.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                  {t.home.emptyMemories}
                </Text>
              ) : (
                <View style={styles.recentList}>
                  {recentItems.map((entry) => (
                    <ScalePressable
                      key={`${entry.kind}_${entry.id}`}
                      activeScale={0.985}
                      onPress={() => {
                        if (entry.kind === 'food') setSelectedFood(entry.raw);
                        else if (entry.kind === 'place') setSelectedPlace(entry.raw);
                        else router.push('/(tabs)/timeline');
                      }}
                    >
                      <View
                        style={[
                          styles.recentRow,
                          { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md },
                        ]}
                      >
                        {entry.image ? (
                          <Image source={{ uri: entry.image }} style={styles.recentThumb} resizeMode="cover" />
                        ) : (
                          <View style={[styles.recentThumbFallback, { backgroundColor: colors.primarySoft }]}>
                            <Text style={styles.recentEmoji}>
                              {entry.kind === 'food' ? '🍜' : entry.kind === 'place' ? '📍' : entry.mood}
                            </Text>
                          </View>
                        )}
                        <View style={styles.recentInfo}>
                          <Text style={[styles.recentTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                            {entry.title}
                          </Text>
                          <Text style={[styles.recentMeta, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                            {entry.kind === 'food'
                              ? t.timeline.typeFood
                              : entry.kind === 'place'
                              ? t.timeline.typePlace
                              : t.timeline.typeNote}{' '}
                            · {formatDateVN(entry.date)}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      </View>
                    </ScalePressable>
                  ))}
                </View>
              )}
            </Card>
          </FadeInView>
        </ResponsiveContainer>
      </ScrollView>

      <RandomPickerModal
        visible={randomOpen}
        onClose={() => setRandomOpen(false)}
        onOpenFood={(f) => setSelectedFood(f)}
        onOpenPlace={(p) => setSelectedPlace(p)}
      />

      <FoodFormModal
        visible={foodFormOpen}
        editingFood={editingFood}
        onClose={() => {
          setFoodFormOpen(false);
          setEditingFood(null);
        }}
      />
      <FoodDetailModal
        food={selectedFood}
        onClose={() => setSelectedFood(null)}
        onEdit={(f) => {
          setEditingFood(f);
          setFoodFormOpen(true);
        }}
        onOpenPlace={(p) => setSelectedPlace(p)}
      />

      <PlaceFormModal
        visible={placeFormOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setPlaceFormOpen(false);
          setEditingPlace(null);
        }}
      />
      <PlaceDetailModal
        place={selectedPlace}
        onClose={() => setSelectedPlace(null)}
        onEdit={(p) => {
          setEditingPlace(p);
          setPlaceFormOpen(true);
        }}
        onOpenFood={(f) => setSelectedFood(f)}
      />

      <DiaryNoteModal visible={noteFormOpen} onClose={() => setNoteFormOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingVertical: 18, paddingBottom: 40 },
  container: { gap: 18 },
  topUtilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBar: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderWidth: 1,
  },
  searchPlaceholder: {
    fontSize: 13,
    flex: 1,
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  randomCard: {
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  randomTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  diceBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diceEmoji: {
    fontSize: 22,
  },
  randomTextCol: {
    flex: 1,
    gap: 3,
  },
  randomTitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  randomSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  randomPill: {
    alignSelf: 'flex-start',
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  randomPillText: {
    fontSize: 13,
  },
  quickAddRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCol: {
    flex: 1,
  },
  quickBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    gap: 8,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
  },
  sectionCard: {
    padding: 18,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
  },
  viewAllBtn: {
    flexShrink: 0,
  },
  viewAll: {
    fontSize: 12,
  },
  wishStrip: {
    gap: 12,
  },
  wishCard: {
    width: 152,
    padding: 14,
    borderWidth: 1,
    gap: 8,
  },
  wishEmoji: {
    fontSize: 22,
  },
  wishName: {
    fontSize: 13,
    minHeight: 36,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 12,
  },
  recentList: {
    gap: 10,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    gap: 12,
  },
  recentThumb: {
    width: 50,
    height: 50,
    borderRadius: 12,
  },
  recentThumbFallback: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentEmoji: {
    fontSize: 22,
  },
  recentInfo: {
    flex: 1,
    gap: 3,
  },
  recentTitle: {
    fontSize: 14,
  },
  recentMeta: {
    fontSize: 12,
  },
});
