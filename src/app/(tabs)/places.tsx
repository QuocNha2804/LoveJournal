import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { FoodItem, PlaceItem } from '@/types/journal';
import { openGoogleMapsDirections } from '@/utils/mapLinks';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { FoodFormModal } from '@/components/FoodFormModal';
import { LeafletMap } from '@/components/LeafletMap';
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

export default function PlacesScreen() {
  const { places, settings, togglePlaceFavorite, deletePlace } = useJournal();
  const { colors, fonts, isDark, radii } = useTheme();
  const { t } = useI18n();
  const { columns, isMobile } = useResponsiveColumns();

  const [tab, setTab] = useState<'list' | 'map'>('list');
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [detailPlace, setDetailPlace] = useState<PlaceItem | null>(null);
  const [deletingPlace, setDeletingPlace] = useState<PlaceItem | null>(null);

  const [detailFood, setDetailFood] = useState<FoodItem | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [foodFormOpen, setFoodFormOpen] = useState(false);

  const categories = useMemo(
    () => [
      { key: 'all', label: t.common.all },
      { key: 'food', label: t.places.categories.food },
      { key: 'cafe', label: t.places.categories.cafe },
      { key: 'fun', label: t.places.categories.fun },
      { key: 'other', label: t.places.categories.other },
      ...settings.customCategories.map((c) => ({ key: c, label: c })),
    ],
    [t, settings.customCategories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places
      .filter((p) => {
        if (selectedCat !== 'all' && p.category !== selectedCat) return false;
        if (favOnly && !p.isFavorite) return false;
        if (wishlistOnly && !p.isWishlist) return false;
        if (q) {
          const hay = `${p.name} ${p.address ?? ''} ${p.notes ?? ''} ${p.tags.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name, 'vi');
        if (sortBy === 'rating') return b.rating - a.rating;
        const da = a.visitDate || a.createdAt;
        const db = b.visitDate || b.createdAt;
        return db > da ? 1 : -1;
      });
  }, [places, selectedCat, favOnly, wishlistOnly, query, sortBy]);

  const mappedPlaces = useMemo(
    () => filtered.filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number'),
    [filtered]
  );

  const cardWidth = columns === 3 ? '31.8%' : columns === 2 ? '48.5%' : '100%';

  const activeFilterCount =
    (favOnly ? 1 : 0) + (wishlistOnly ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0);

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
                  fontSize: isMobile ? 21 : 28,
                  lineHeight: isMobile ? 28 : 34,
                },
              ]}
            >
              {t.places.title}
            </Text>
            <Button
              title={t.places.addButton}
              size="sm"
              icon="add-circle-outline"
              style={styles.headerBtn}
              textStyle={styles.headerBtnText}
              onPress={() => {
                setEditingPlace(null);
                setFormOpen(true);
              }}
            />
          </View>

          <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.full }]}>
            <Pressable
              onPress={() => setTab('list')}
              style={[
                styles.segBtn,
                tab === 'list' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="list" size={16} color={tab === 'list' ? colors.white : colors.textSecondary} />
              <Text
                style={[
                  styles.segText,
                  { color: tab === 'list' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                {t.places.listView} ({filtered.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('map')}
              style={[
                styles.segBtn,
                tab === 'map' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="map" size={16} color={tab === 'map' ? colors.white : colors.textSecondary} />
              <Text
                style={[
                  styles.segText,
                  { color: tab === 'map' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                {t.places.mapView} ({mappedPlaces.length})
              </Text>
            </Pressable>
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
                placeholder={t.places.searchPlaceholder}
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
            contentContainerStyle={styles.filterRow}
          >
            {categories.map((c) => (
              <Chip
                key={c.key}
                label={c.label}
                selected={selectedCat === c.key}
                onPress={() => setSelectedCat(c.key)}
              />
            ))}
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
                  {t.common.filter}
                </Text>
                <View style={styles.filterWrap}>
                  <Chip
                    label={t.common.favorites}
                    icon="heart"
                    selected={favOnly}
                    onPress={() => setFavOnly((v) => !v)}
                  />
                  <Chip
                    label={t.common.wishlist}
                    icon="sparkles"
                    tone="peach"
                    selected={wishlistOnly}
                    onPress={() => setWishlistOnly((v) => !v)}
                  />
                </View>
              </View>

              {activeFilterCount > 0 ? (
                <Pressable
                  onPress={() => {
                    setFavOnly(false);
                    setWishlistOnly(false);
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

          {tab === 'map' ? (
            <Card style={styles.mapCard}>
              <Text style={[styles.pinCount, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                📍 {t.places.pinCount.replace('{count}', String(mappedPlaces.length))}
              </Text>
              {mappedPlaces.length === 0 ? (
                <Text style={[styles.noPins, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                  {t.places.noMapPins}
                </Text>
              ) : (
                <View style={[styles.mapWrap, { borderColor: colors.border }]}>
                  <LeafletMap
                    mode="overview"
                    height={460}
                    places={mappedPlaces}
                    onSelectPlace={(id) => {
                      const found = places.find((p) => p.id === id);
                      if (found) setDetailPlace(found);
                    }}
                    onDirections={(id) => {
                      const found = places.find((p) => p.id === id);
                      if (found) void openGoogleMapsDirections(found);
                    }}
                  />
                </View>
              )}
            </Card>
          ) : filtered.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🗺️</Text>
              <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                {t.places.emptyTitle}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                {t.places.emptySubtitle}
              </Text>
              <Button
                title={t.places.addButton}
                icon="add"
                onPress={() => {
                  setEditingPlace(null);
                  setFormOpen(true);
                }}
              />
            </Card>
          ) : (
            <View style={styles.grid}>
              {filtered.map((item) => {
                const catLabel =
                  (t.places.categories as Record<string, string>)[item.category] ?? item.category;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setDetailPlace(item)}
                    style={({ pressed }) => [
                      styles.card,
                      {
                        width: cardWidth,
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                        borderRadius: radii.lg,
                        opacity: pressed ? 0.92 : 1,
                      },
                      getSoftShadow(isDark, 'sm'),
                    ]}
                  >
                    <View style={styles.imgWrap}>
                      {item.image ? (
                        <Image source={{ uri: item.image }} style={styles.img} resizeMode="cover" />
                      ) : (
                        <View style={[styles.imgPlaceholder, { backgroundColor: colors.peachSoft }]}>
                          <Text style={styles.placeholderEmoji}>📍</Text>
                        </View>
                      )}
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          togglePlaceFavorite(item.id);
                        }}
                        style={[styles.favBtn, { backgroundColor: colors.card }]}
                      >
                        <Ionicons
                          name={item.isFavorite ? 'heart' : 'heart-outline'}
                          size={16}
                          color={colors.primary}
                        />
                      </Pressable>
                      <View style={[styles.catBadge, { backgroundColor: colors.card }]}>
                        <Text style={[styles.catBadgeText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                          {catLabel}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBody}>
                      <Text style={[styles.cardName, { color: colors.text, fontFamily: fonts.bold }]} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <View style={styles.ratingRow}>
                        <StarRating value={item.rating} readonly size={14} />
                        {item.isWishlist ? (
                          <Text style={[styles.wishPill, { backgroundColor: colors.peachSoft, color: colors.peach, fontFamily: fonts.bold }]}>
                            Wishlist
                          </Text>
                        ) : null}
                      </View>
                      {item.address ? (
                        <Text style={[styles.address, { color: colors.textMuted, fontFamily: fonts.medium }]} numberOfLines={2}>
                          📍 {item.address}
                        </Text>
                      ) : null}
                      <View style={styles.cardFooterRow}>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            void openGoogleMapsDirections(item);
                          }}
                          style={[
                            styles.dirBtn,
                            { backgroundColor: colors.primarySoft, borderRadius: radii.full },
                          ]}
                        >
                          <Ionicons name="navigate" size={14} color={colors.primaryDark} />
                          <Text style={[styles.dirText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                            {t.common.directions}
                          </Text>
                        </Pressable>
                        <View style={styles.cardActions}>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              setEditingPlace(item);
                              setFormOpen(true);
                            }}
                            hitSlop={8}
                          >
                            <Ionicons name="create-outline" size={17} color={colors.primaryDark} />
                          </Pressable>
                          <Pressable
                            onPress={(e) => {
                              e.stopPropagation();
                              setDeletingPlace(item);
                            }}
                            hitSlop={8}
                          >
                            <Ionicons name="trash-outline" size={17} color={colors.danger} />
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <PlaceFormModal
        visible={formOpen}
        editingPlace={editingPlace}
        defaultWishlist={wishlistOnly}
        onClose={() => {
          setFormOpen(false);
          setEditingPlace(null);
        }}
      />

      <PlaceDetailModal
        place={detailPlace}
        onClose={() => setDetailPlace(null)}
        onEdit={(p) => {
          setEditingPlace(p);
          setFormOpen(true);
        }}
        onOpenFood={(f) => setDetailFood(f)}
      />

      <FoodDetailModal
        food={detailFood}
        onClose={() => setDetailFood(null)}
        onEdit={(f) => {
          setEditingFood(f);
          setFoodFormOpen(true);
        }}
        onOpenPlace={(p) => setDetailPlace(p)}
      />

      <FoodFormModal
        visible={foodFormOpen}
        editingFood={editingFood}
        onClose={() => {
          setFoodFormOpen(false);
          setEditingFood(null);
        }}
      />

      <ConfirmModal
        visible={!!deletingPlace}
        title={t.places.deleteTitle}
        message={t.places.deleteMsg.replace('{name}', deletingPlace?.name ?? '')}
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setDeletingPlace(null)}
        onConfirm={() => {
          if (deletingPlace) deletePlace(deletingPlace.id);
          setDeletingPlace(null);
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
    paddingHorizontal: 10,
  },
  headerBtnText: {
    fontSize: 12,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  segText: { fontSize: 13 },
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
  filterScroll: { flexGrow: 0, width: '100%' },
  filterRow: { gap: 8, paddingVertical: 2, alignItems: 'center' },
  filterPanel: { padding: 14, gap: 12 },
  filterGroup: { gap: 6 },
  filterLabel: { fontSize: 12 },
  filterWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resetLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    paddingTop: 2,
  },
  resetLinkText: { fontSize: 12 },
  mapCard: { gap: 10 },
  pinCount: { fontSize: 13 },
  noPins: { fontSize: 13, textAlign: 'center', paddingVertical: 24 },
  mapWrap: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 10,
  },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17 },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 280 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  imgWrap: {
    width: '100%',
    height: 148,
    position: 'relative',
  },
  img: { width: '100%', height: '100%' },
  imgPlaceholder: {
    width: '100%',
    height: '100%',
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
  catBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  catBadgeText: { fontSize: 11 },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  cardName: { fontSize: 15, lineHeight: 20 },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wishPill: {
    fontSize: 10,
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  address: { fontSize: 12, lineHeight: 17 },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dirText: { fontSize: 12 },
});
