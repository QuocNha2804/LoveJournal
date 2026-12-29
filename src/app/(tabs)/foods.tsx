import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { FoodItem, PlaceItem } from '@/types/journal';
import { formatDateVN } from '@/utils/dateLove';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { FoodFormModal } from '@/components/FoodFormModal';
import { PlaceDetailModal } from '@/components/PlaceDetailModal';
import { PlaceFormModal } from '@/components/PlaceFormModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ResponsiveContainer, useResponsiveColumns } from '@/components/ui/ResponsiveContainer';
import { StarRating } from '@/components/ui/StarRating';
import { getSoftShadow } from '@/theme/tokens';

type SortMode = 'newest' | 'name' | 'rating';
type ScopeMode = 'all' | 'tried' | 'wishlist';

export default function FoodsScreen() {
  const { foods, places, toggleFoodFavorite, deleteFood } = useJournal();
  const { colors, fonts, isDark, radii } = useTheme();
  const { t } = useI18n();
  const { columns, isMobile } = useResponsiveColumns();

  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [scope, setScope] = useState<ScopeMode>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [minRating, setMinRating] = useState<number>(0);
  const [favOnly, setFavOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [detailFood, setDetailFood] = useState<FoodItem | null>(null);
  const [deletingFood, setDeletingFood] = useState<FoodItem | null>(null);
  const [detailPlace, setDetailPlace] = useState<PlaceItem | null>(null);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [placeFormOpen, setPlaceFormOpen] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    foods.forEach((f) => f.tags.forEach((tag) => set.add(tag)));
    return Array.from(set);
  }, [foods]);

  const placeMap = useMemo(() => {
    const map: Record<string, PlaceItem> = {};
    places.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [places]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods
      .filter((f) => {
        if (scope === 'tried' && f.isWishlist) return false;
        if (scope === 'wishlist' && !f.isWishlist) return false;
        if (favOnly && !f.isFavorite) return false;
        if (minRating > 0 && f.rating < minRating) return false;
        if (selectedTag && !f.tags.includes(selectedTag)) return false;
        if (q) {
          const hay = `${f.name} ${f.notes ?? ''} ${f.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name, 'vi');
        if (sortBy === 'rating') return b.rating - a.rating;
        const da = a.date || a.createdAt;
        const db = b.date || b.createdAt;
        return db > da ? 1 : -1;
      });
  }, [foods, scope, favOnly, minRating, selectedTag, query, sortBy]);

  const gridCols = columns === 3 ? 3 : 2;

  const gridRows = useMemo(() => {
    const rows: FoodItem[][] = [];
    for (let i = 0; i < filtered.length; i += gridCols) {
      rows.push(filtered.slice(i, i + gridCols));
    }
    return rows;
  }, [filtered, gridCols]);

  const renderFoodCard = (item: FoodItem, isGrid: boolean) => {
    const linkedPlace = item.placeId ? placeMap[item.placeId] : undefined;
    return (
      <Pressable
        key={item.id}
        onPress={() => setDetailFood(item)}
        style={({ pressed }) => [
          isGrid ? styles.gridCard : styles.listCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: radii.lg,
            opacity: pressed ? 0.92 : 1,
          },
          getSoftShadow(isDark, 'sm'),
        ]}
      >
        <View
          style={
            isGrid
              ? [styles.gridImgWrap, { height: isMobile ? 132 : 156 }]
              : styles.listImgWrap
          }
        >
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={styles.img}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.imgPlaceholder, { backgroundColor: colors.primarySoft }]}>
              <Text style={styles.placeholderEmoji}>🍜</Text>
            </View>
          )}
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggleFoodFavorite(item.id);
            }}
            style={[styles.favBtn, { backgroundColor: colors.card }]}
          >
            <Ionicons
              name={item.isFavorite ? 'heart' : 'heart-outline'}
              size={16}
              color={colors.primary}
            />
          </Pressable>
          {item.isWishlist ? (
            <View style={[styles.wishTag, { backgroundColor: colors.peach }]}>
              <Text style={[styles.wishTagText, { color: colors.white, fontFamily: fonts.bold }]}>
                Wishlist
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.cardBody, isGrid && styles.gridCardBody]}>
          <Text
            style={[
              styles.cardName,
              isGrid && styles.gridCardName,
              { color: colors.text, fontFamily: fonts.bold },
            ]}
          >
            {item.name}
          </Text>
          <View style={styles.ratingDateRow}>
            <StarRating value={item.rating} readonly size={isGrid ? 12 : 13} />
            {item.date ? (
              <Text style={[styles.dateText, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                {formatDateVN(item.date)}
              </Text>
            ) : null}
          </View>
          {linkedPlace ? (
            <Text
              style={[styles.placeText, { color: colors.primaryDark, fontFamily: fonts.semibold }]}
            >
              📍 {linkedPlace.name}
            </Text>
          ) : null}
          {item.tags.length > 0 ? (
            <View style={styles.tagMiniRow}>
              {item.tags.map((tag) => (
                <Text
                  key={tag}
                  style={[
                    styles.tagMini,
                    { backgroundColor: colors.primarySoft, color: colors.primaryDark, fontFamily: fonts.semibold },
                  ]}
                >
                  #{tag}
                </Text>
              ))}
            </View>
          ) : null}
          <View style={styles.cardActions}>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setEditingFood(item);
                setFormOpen(true);
              }}
              hitSlop={8}
            >
              <Ionicons name="create-outline" size={17} color={colors.primaryDark} />
            </Pressable>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setDeletingFood(item);
              }}
              hitSlop={8}
            >
              <Ionicons name="trash-outline" size={17} color={colors.danger} />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  const activeFilterCount =
    (minRating > 0 ? 1 : 0) + (selectedTag !== null ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer style={styles.container}>
          <View style={styles.headerRow}>
            <Text
              style={[
                styles.title,
                {
                  color: colors.text,
                  fontFamily: fonts.display,
                  fontSize: isMobile ? 24 : 28,
                  lineHeight: isMobile ? 30 : 34,
                },
              ]}
            >
              {t.foods.title}
            </Text>
            <Button
              title={t.foods.addButton}
              size="sm"
              icon="add-circle-outline"
              style={styles.headerBtn}
              textStyle={styles.headerBtnText}
              onPress={() => {
                setEditingFood(null);
                setFormOpen(true);
              }}
            />
          </View>

          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.foods.searchPlaceholder}
                placeholderTextColor={colors.textMuted}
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
              <Ionicons
                name="options-outline"
                size={18}
                color={colors.primaryDark}
              />
              {activeFilterCount > 0 ? (
                <View style={[styles.filterBadge, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.filterBadgeText, { color: colors.white, fontFamily: fonts.bold }]}>
                    {activeFilterCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => setViewMode((v) => (v === 'grid' ? 'list' : 'grid'))}
              style={[
                styles.iconToggle,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: 20 },
              ]}
            >
              <Ionicons
                name={viewMode === 'grid' ? 'list' : 'grid'}
                size={18}
                color={colors.primaryDark}
              />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            <Chip label={t.common.all} selected={scope === 'all'} onPress={() => setScope('all')} />
            <Chip label={t.common.tried} selected={scope === 'tried'} onPress={() => setScope('tried')} tone="success" />
            <Chip label={t.common.wishlist} selected={scope === 'wishlist'} onPress={() => setScope('wishlist')} tone="peach" />
            <Chip
              label={t.common.favorites}
              icon="heart"
              selected={favOnly}
              onPress={() => setFavOnly((v) => !v)}
            />
          </ScrollView>

          {filtersOpen ? (
            <Card soft shadowLevel="none" style={styles.filterPanel}>
              <View style={styles.filterGroup}>
                <Text style={[styles.filterLabel, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
                  {t.common.sort}
                </Text>
                <View style={styles.filterWrap}>
                  <Chip label={t.common.newest} selected={sortBy === 'newest'} onPress={() => setSortBy('newest')} />
                  <Chip label={t.common.ratingHigh} selected={sortBy === 'rating'} onPress={() => setSortBy('rating')} />
                  <Chip label={t.common.nameAsc} selected={sortBy === 'name'} onPress={() => setSortBy('name')} />
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={[styles.filterLabel, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
                  {t.common.rating}
                </Text>
                <View style={styles.filterWrap}>
                  <Chip label={t.common.all} selected={minRating === 0} onPress={() => setMinRating(0)} tone="muted" />
                  <Chip label="4★+" selected={minRating === 4} onPress={() => setMinRating(4)} />
                  <Chip label="5★" selected={minRating === 5} onPress={() => setMinRating(5)} />
                </View>
              </View>

              {allTags.length > 0 ? (
                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
                    {t.common.tags}
                  </Text>
                  <View style={styles.filterWrap}>
                    <Chip
                      label={`#${t.common.all}`}
                      selected={selectedTag === null}
                      onPress={() => setSelectedTag(null)}
                      tone="muted"
                    />
                    {allTags.map((tag) => (
                      <Chip
                        key={tag}
                        label={`#${tag}`}
                        selected={selectedTag === tag}
                        onPress={() => setSelectedTag((cur) => (cur === tag ? null : tag))}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {activeFilterCount > 0 ? (
                <Pressable
                  onPress={() => {
                    setMinRating(0);
                    setSelectedTag(null);
                    setSortBy('newest');
                  }}
                  style={styles.resetLink}
                >
                  <Ionicons name="refresh" size={13} color={colors.primaryDark} />
                  <Text style={[styles.resetLinkText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                    {t.common.resetFilter}
                  </Text>
                </Pressable>
              ) : null}
            </Card>
          ) : null}

          {filtered.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🍽️</Text>
              <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                {t.foods.emptyTitle}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                {t.foods.emptySubtitle}
              </Text>
              <Button
                title={t.foods.addButton}
                icon="add"
                onPress={() => {
                  setEditingFood(null);
                  setFormOpen(true);
                }}
              />
            </Card>
          ) : viewMode === 'grid' ? (
            <View style={styles.gridWrap}>
              {gridRows.map((row, rowIndex) => (
                <View key={`row_${rowIndex}`} style={styles.gridRow}>
                  {row.map((item) => (
                    <View key={item.id} style={styles.gridCell}>
                      {renderFoodCard(item, true)}
                    </View>
                  ))}
                  {row.length < gridCols
                    ? Array.from({ length: gridCols - row.length }).map((_, fillerIdx) => (
                        <View key={`filler_${rowIndex}_${fillerIdx}`} style={styles.gridCell} />
                      ))
                    : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.list}>
              {filtered.map((item) => renderFoodCard(item, false))}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <FoodFormModal
        visible={formOpen}
        editingFood={editingFood}
        defaultWishlist={scope === 'wishlist'}
        onClose={() => {
          setFormOpen(false);
          setEditingFood(null);
        }}
      />

      <FoodDetailModal
        food={detailFood}
        onClose={() => setDetailFood(null)}
        onEdit={(f) => {
          setEditingFood(f);
          setFormOpen(true);
        }}
        onOpenPlace={(p) => setDetailPlace(p)}
      />

      <PlaceDetailModal
        place={detailPlace}
        onClose={() => setDetailPlace(null)}
        onEdit={(p) => {
          setEditingPlace(p);
          setPlaceFormOpen(true);
        }}
        onOpenFood={(f) => setDetailFood(f)}
      />

      <PlaceFormModal
        visible={placeFormOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setPlaceFormOpen(false);
          setEditingPlace(null);
        }}
      />

      <ConfirmModal
        visible={!!deletingFood}
        title={t.foods.deleteTitle}
        message={t.foods.deleteMsg.replace('{name}', deletingFood?.name ?? '')}
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setDeletingFood(null)}
        onConfirm={() => {
          if (deletingFood) deleteFood(deletingFood.id);
          setDeletingFood(null);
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
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flexShrink: 1 },
  headerBtn: {
    flexShrink: 0,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  headerBtnText: {
    fontSize: 12,
  },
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
    borderWidth: 1,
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
  filterPanel: {
    padding: 14,
    gap: 12,
  },
  filterGroup: {
    gap: 6,
  },
  filterLabel: {
    fontSize: 12,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  resetLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    paddingTop: 2,
  },
  resetLinkText: {
    fontSize: 12,
  },
  filterScroll: {
    flexGrow: 0,
    width: '100%',
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 10,
  },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17 },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 280 },
  gridWrap: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'stretch',
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
  },
  list: {
    gap: 10,
  },
  gridCard: {
    flex: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
  listCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    overflow: 'hidden',
  },
  gridImgWrap: {
    width: '100%',
    height: 132,
    position: 'relative',
    overflow: 'hidden',
  },
  listImgWrap: {
    width: 104,
    minHeight: 112,
    position: 'relative',
    overflow: 'hidden',
  },
  img: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  imgPlaceholder: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: { fontSize: 38 },
  favBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  wishTagText: {
    fontSize: 10,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    padding: 12,
    gap: 6,
  },
  gridCardBody: {
    padding: 10,
    gap: 5,
  },
  cardName: {
    fontSize: 15,
    lineHeight: 20,
  },
  gridCardName: {
    fontSize: 14,
    lineHeight: 19,
  },
  ratingDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  dateText: {
    fontSize: 11,
  },
  placeText: {
    fontSize: 12,
  },
  tagMiniRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  tagMini: {
    fontSize: 10,
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 14,
    marginTop: 'auto',
    paddingTop: 4,
  },
});
