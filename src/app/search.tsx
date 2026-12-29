import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { DiaryNote, FoodItem, PlaceItem } from '@/types/journal';
import { formatDateVN } from '@/utils/dateLove';
import { DiaryNoteModal } from '@/components/DiaryNoteModal';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { FoodFormModal } from '@/components/FoodFormModal';
import { PlaceDetailModal } from '@/components/PlaceDetailModal';
import { PlaceFormModal } from '@/components/PlaceFormModal';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DateInput } from '@/components/ui/DateInput';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';

type SearchType = 'all' | 'food' | 'place' | 'note';

type ResultItem =
  | { kind: 'food'; id: string; title: string; sub: string; date: string; image?: string; raw: FoodItem }
  | { kind: 'place'; id: string; title: string; sub: string; date: string; image?: string; raw: PlaceItem }
  | { kind: 'note'; id: string; title: string; sub: string; date: string; image?: string; raw: DiaryNote };

export default function SearchScreen() {
  const { foods, places, notes } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SearchType>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [minRating, setMinRating] = useState<number>(0);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [foodFormOpen, setFoodFormOpen] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [placeFormOpen, setPlaceFormOpen] = useState(false);

  const [editingNote, setEditingNote] = useState<DiaryNote | null>(null);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    foods.forEach((f) => f.tags.forEach((tag) => set.add(tag)));
    places.forEach((p) => p.tags.forEach((tag) => set.add(tag)));
    return Array.from(set);
  }, [foods, places]);

  const topFood = useMemo(() => {
    if (foods.length === 0) return null;
    const sorted = [...foods].sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
      return b.rating - a.rating;
    });
    return sorted[0];
  }, [foods]);

  const placeBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    places.forEach((p) => {
      const label = (t.places.categories as Record<string, string>)[p.category] ?? p.category;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map);
  }, [places, t]);

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: ResultItem[] = [];

    const inDateRange = (dateStr: string) => {
      const d = dateStr.slice(0, 10);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    };

    if (typeFilter === 'all' || typeFilter === 'food') {
      foods.forEach((f) => {
        const d = f.date || f.createdAt.slice(0, 10);
        if (onlyFavorites && !f.isFavorite) return;
        if (onlyWishlist && !f.isWishlist) return;
        if (minRating > 0 && f.rating < minRating) return;
        if (selectedTag && !f.tags.includes(selectedTag)) return;
        if (!inDateRange(d)) return;
        if (q) {
          const hay = `${f.name} ${f.notes ?? ''} ${f.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        list.push({
          kind: 'food',
          id: `f_${f.id}`,
          title: f.name,
          sub: `${'★'.repeat(f.rating)}${f.tags.length ? ' · #' + f.tags.slice(0, 2).join(' #') : ''}`,
          date: d,
          image: f.image,
          raw: f,
        });
      });
    }

    if (typeFilter === 'all' || typeFilter === 'place') {
      places.forEach((p) => {
        const d = p.visitDate || p.createdAt.slice(0, 10);
        if (onlyFavorites && !p.isFavorite) return;
        if (onlyWishlist && !p.isWishlist) return;
        if (minRating > 0 && p.rating < minRating) return;
        if (selectedTag && !p.tags.includes(selectedTag)) return;
        if (!inDateRange(d)) return;
        if (q) {
          const hay = `${p.name} ${p.address ?? ''} ${p.notes ?? ''} ${p.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        list.push({
          kind: 'place',
          id: `p_${p.id}`,
          title: p.name,
          sub: p.address || `${'★'.repeat(p.rating)}`,
          date: d,
          image: p.image,
          raw: p,
        });
      });
    }

    if (typeFilter === 'all' || typeFilter === 'note') {
      if (!onlyFavorites && !onlyWishlist && minRating === 0 && !selectedTag) {
        notes.forEach((n) => {
          if (!inDateRange(n.date)) return;
          if (q) {
            const hay = `${n.title} ${n.content}`.toLowerCase();
            if (!hay.includes(q)) return;
          }
          list.push({
            kind: 'note',
            id: `n_${n.id}`,
            title: `${n.mood} ${n.title}`,
            sub: n.content,
            date: n.date,
            image: n.image,
            raw: n,
          });
        });
      }
    }

    return list.sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [
    foods,
    places,
    notes,
    query,
    typeFilter,
    selectedTag,
    minRating,
    onlyFavorites,
    onlyWishlist,
    dateFrom,
    dateTo,
  ]);

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setSelectedTag(null);
    setMinRating(0);
    setOnlyFavorites(false);
    setOnlyWishlist(false);
    setDateFrom('');
    setDateTo('');
  };

  const activeFilterCount =
    (onlyFavorites ? 1 : 0) +
    (onlyWishlist ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (selectedTag !== null ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer style={styles.container}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.full }]}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
              {t.search.title}
            </Text>
          </View>

          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.card, borderColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.search.placeholder}
                placeholderTextColor={colors.textMuted}
                autoFocus
                style={[styles.searchInput, { color: colors.text, fontFamily: fonts.medium }]}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={() => setFiltersOpen((v) => !v)}
              accessibilityLabel={t.common.filter}
              style={[
                styles.iconToggle,
                {
                  backgroundColor: filtersOpen || activeFilterCount > 0 ? colors.primarySoft : colors.card,
                  borderColor: filtersOpen || activeFilterCount > 0 ? colors.primary : colors.border,
                  borderRadius: 20,
                },
              ]}
            >
              <Ionicons name="options-outline" size={18} color={colors.primaryDark} />
              {activeFilterCount > 0 ? (
                <View style={[styles.filterBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.filterBadgeText, { color: colors.white, fontFamily: fonts.bold }]}>
                    {activeFilterCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.chipRow}
          >
            <Chip label={t.common.all} selected={typeFilter === 'all'} onPress={() => setTypeFilter('all')} />
            <Chip label={t.timeline.typeFood} selected={typeFilter === 'food'} onPress={() => setTypeFilter('food')} />
            <Chip label={t.timeline.typePlace} selected={typeFilter === 'place'} onPress={() => setTypeFilter('place')} tone="peach" />
            <Chip label={t.timeline.typeNote} selected={typeFilter === 'note'} onPress={() => setTypeFilter('note')} tone="success" />
          </ScrollView>

          {filtersOpen ? (
            <Card soft shadowLevel="none" style={styles.filterCard}>
              <View style={styles.filterWrap}>
                <Chip
                  label={t.search.onlyFavorites}
                  icon="heart"
                  selected={onlyFavorites}
                  onPress={() => setOnlyFavorites((v) => !v)}
                />
                <Chip
                  label={t.search.onlyWishlist}
                  icon="sparkles"
                  tone="peach"
                  selected={onlyWishlist}
                  onPress={() => setOnlyWishlist((v) => !v)}
                />
                <Chip label="4★+" selected={minRating === 4} onPress={() => setMinRating((r) => (r === 4 ? 0 : 4))} />
                <Chip label="5★" selected={minRating === 5} onPress={() => setMinRating((r) => (r === 5 ? 0 : 5))} />
                <Chip label={t.common.resetFilter} icon="refresh" tone="muted" onPress={resetFilters} />
              </View>

              {allTags.length > 0 ? (
                <View style={styles.filterWrap}>
                  {allTags.map((tag) => (
                    <Chip
                      key={tag}
                      label={`#${tag}`}
                      selected={selectedTag === tag}
                      onPress={() => setSelectedTag((cur) => (cur === tag ? null : tag))}
                    />
                  ))}
                </View>
              ) : null}

              <View style={styles.dateRangeRow}>
                <View style={styles.flex1}>
                  <DateInput label={t.search.dateFrom} value={dateFrom} onChange={setDateFrom} />
                </View>
                <View style={styles.flex1}>
                  <DateInput label={t.search.dateTo} value={dateTo} onChange={setDateTo} />
                </View>
              </View>
            </Card>
          ) : null}

          <Card soft style={styles.statsCard}>
            <Text style={[styles.statsTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              📊 {t.home.quickStats}
            </Text>
            <View style={styles.statsRow}>
              <Text style={[styles.statsLine, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                🍜 {foods.length} · 📍 {places.length} · 📖 {notes.length}
              </Text>
            </View>
            {topFood ? (
              <Text style={[styles.topFood, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                ⭐ {t.search.topFavoriteFood}: {topFood.name}
              </Text>
            ) : null}
            {placeBreakdown.length > 0 ? (
              <View style={styles.breakdownRow}>
                {placeBreakdown.map(([label, count]) => (
                  <Chip key={label} label={`${label}: ${count}`} tone="muted" />
                ))}
              </View>
            ) : null}
          </Card>

          <Text style={[styles.resultCount, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
            {t.search.resultsCount.replace('{count}', String(results.length))}
          </Text>

          {results.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🔍</Text>
              <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                {t.search.noResults}
              </Text>
            </Card>
          ) : (
            <View style={styles.resultsList}>
              {results.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    if (item.kind === 'food') setSelectedFood(item.raw);
                    else if (item.kind === 'place') setSelectedPlace(item.raw);
                    else {
                      setEditingNote(item.raw);
                      setNoteModalOpen(true);
                    }
                  }}
                  style={[
                    styles.resultRow,
                    { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.md },
                  ]}
                >
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.thumb} resizeMode="cover" />
                  ) : (
                    <View style={[styles.thumbFallback, { backgroundColor: colors.primarySoft }]}>
                      <Text style={styles.thumbEmoji}>
                        {item.kind === 'food' ? '🍜' : item.kind === 'place' ? '📍' : '📝'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.resultInfo}>
                    <Text style={[styles.resultTitle, { color: colors.text, fontFamily: fonts.bold }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.resultSub, { color: colors.textSecondary, fontFamily: fonts.medium }]} numberOfLines={1}>
                      {item.sub}
                    </Text>
                    <Text style={[styles.resultDate, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                      {formatDateVN(item.date)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <FoodDetailModal
        food={selectedFood}
        onClose={() => setSelectedFood(null)}
        onEdit={(f) => {
          setEditingFood(f);
          setFoodFormOpen(true);
        }}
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

      <PlaceDetailModal
        place={selectedPlace}
        onClose={() => setSelectedPlace(null)}
        onEdit={(p) => {
          setEditingPlace(p);
          setPlaceFormOpen(true);
        }}
        onOpenFood={(f) => setSelectedFood(f)}
      />
      <PlaceFormModal
        visible={placeFormOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setPlaceFormOpen(false);
          setEditingPlace(null);
        }}
      />

      <DiaryNoteModal
        visible={noteModalOpen}
        editingNote={editingNote}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  container: { gap: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: { fontSize: 30, lineHeight: 36, flex: 1 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderWidth: 1.5,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  iconToggle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: {
    fontSize: 10,
    lineHeight: 12,
  },
  filterScroll: { flexGrow: 0, width: '100%' },
  filterCard: { padding: 14, gap: 10 },
  filterWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipRow: { gap: 8, paddingVertical: 2, alignItems: 'center' },
  dateRangeRow: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  statsCard: { gap: 6 },
  statsTitle: { fontSize: 14 },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  statsLine: { fontSize: 13 },
  topFood: { fontSize: 13 },
  breakdownRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  resultCount: { fontSize: 13 },
  emptyCard: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  emptyEmoji: { fontSize: 38 },
  emptyText: { fontSize: 13, textAlign: 'center', maxWidth: 280 },
  resultsList: { gap: 8 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
    gap: 10,
  },
  thumb: { width: 52, height: 52, borderRadius: 12 },
  thumbFallback: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: { fontSize: 22 },
  resultInfo: { flex: 1, gap: 2 },
  resultTitle: { fontSize: 15 },
  resultSub: { fontSize: 12 },
  resultDate: { fontSize: 11 },
});
