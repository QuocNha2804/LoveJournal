import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { DiaryNote, FoodItem, PlaceItem } from '@/types/journal';
import { formatDateVN, getMilestones } from '@/utils/dateLove';
import { DiaryNoteModal } from '@/components/DiaryNoteModal';
import { FoodDetailModal } from '@/components/FoodDetailModal';
import { FoodFormModal } from '@/components/FoodFormModal';
import { PlaceDetailModal } from '@/components/PlaceDetailModal';
import { PlaceFormModal } from '@/components/PlaceFormModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ResponsiveContainer, useResponsiveColumns } from '@/components/ui/ResponsiveContainer';

type TimelineEntry =
  | { kind: 'food'; id: string; date: string; title: string; body?: string; image?: string; raw: FoodItem }
  | { kind: 'place'; id: string; date: string; title: string; body?: string; image?: string; raw: PlaceItem }
  | { kind: 'note'; id: string; date: string; title: string; body?: string; image?: string; mood: string; raw: DiaryNote }
  | { kind: 'milestone'; id: string; date: string; title: string; icon: string };

interface PhotoEntry {
  id: string;
  uri: string;
  caption: string;
  date: string;
}

export default function TimelineScreen() {
  const { profile, foods, places, notes, deleteNote, deleteFood, deletePlace } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { lang, t } = useI18n();
  const { columns, isMobile } = useResponsiveColumns();

  const [tab, setTab] = useState<'feed' | 'album'>('feed');
  const [filter, setFilter] = useState<'all' | 'note' | 'food' | 'place' | 'milestone'>('all');

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<DiaryNote | null>(null);
  const [deletingItem, setDeletingItem] = useState<
    | { kind: 'note'; item: DiaryNote }
    | { kind: 'food'; item: FoodItem }
    | { kind: 'place'; item: PlaceItem }
    | null
  >(null);

  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [foodFormOpen, setFoodFormOpen] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [editingPlace, setEditingPlace] = useState<PlaceItem | null>(null);
  const [placeFormOpen, setPlaceFormOpen] = useState(false);

  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoEntry | null>(null);

  const timelineEntries = useMemo<TimelineEntry[]>(() => {
    const { milestones } = getMilestones(profile.startDate);
    const items: TimelineEntry[] = [
      ...foods.map((f) => ({
        kind: 'food' as const,
        id: `food_${f.id}`,
        date: f.date || f.createdAt.slice(0, 10),
        title: f.name,
        body: f.notes,
        image: f.image,
        raw: f,
      })),
      ...places.map((p) => ({
        kind: 'place' as const,
        id: `place_${p.id}`,
        date: p.visitDate || p.createdAt.slice(0, 10),
        title: p.name,
        body: p.notes || p.address,
        image: p.image,
        raw: p,
      })),
      ...notes.map((n) => ({
        kind: 'note' as const,
        id: `note_${n.id}`,
        date: n.date,
        title: n.title,
        body: n.content,
        image: n.image,
        mood: n.mood,
        raw: n,
      })),
      ...milestones
        .filter((m) => m.achieved)
        .map((m) => ({
          kind: 'milestone' as const,
          id: `ms_${m.id}`,
          date: m.targetDate,
          title: lang === 'vi' ? m.labelVi : m.labelEn,
          icon: m.icon,
        })),
    ];

    return items
      .filter((item) => (filter === 'all' ? true : item.kind === filter))
      .sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [profile.startDate, foods, places, notes, filter, lang]);

  const photos = useMemo<PhotoEntry[]>(() => {
    const list: PhotoEntry[] = [];
    foods.forEach((f) => {
      if (f.image) {
        list.push({ id: `f_${f.id}`, uri: f.image, caption: f.name, date: f.date || f.createdAt.slice(0, 10) });
      }
    });
    places.forEach((p) => {
      if (p.image) {
        list.push({ id: `p_${p.id}`, uri: p.image, caption: p.name, date: p.visitDate || p.createdAt.slice(0, 10) });
      }
    });
    notes.forEach((n) => {
      if (n.image) {
        list.push({ id: `n_${n.id}`, uri: n.image, caption: n.title, date: n.date });
      }
    });
    if (profile.partnerAAvatar) {
      list.push({ id: 'av_a', uri: profile.partnerAAvatar, caption: profile.partnerAName || 'A', date: profile.startDate });
    }
    if (profile.partnerBAvatar) {
      list.push({ id: 'av_b', uri: profile.partnerBAvatar, caption: profile.partnerBName || 'B', date: profile.startDate });
    }
    return list.sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [foods, places, notes, profile]);

  const albumCols = columns === 3 ? '31.8%' : columns === 2 ? '48.5%' : '48%';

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
              {t.timeline.title}
            </Text>
            <Button
              title={t.timeline.addNote}
              size="sm"
              icon="create-outline"
              style={styles.headerBtn}
              textStyle={styles.headerBtnText}
              onPress={() => {
                setEditingNote(null);
                setNoteModalOpen(true);
              }}
            />
          </View>

          <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.full }]}>
            <Pressable
              onPress={() => setTab('feed')}
              style={[
                styles.segBtn,
                tab === 'feed' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="time" size={16} color={tab === 'feed' ? colors.white : colors.textSecondary} />
              <Text
                style={[
                  styles.segText,
                  { color: tab === 'feed' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                {t.timeline.feedTab}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('album')}
              style={[
                styles.segBtn,
                tab === 'album' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons name="images" size={16} color={tab === 'album' ? colors.white : colors.textSecondary} />
              <Text
                style={[
                  styles.segText,
                  { color: tab === 'album' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                {t.timeline.albumTab} ({photos.length})
              </Text>
            </Pressable>
          </View>

          {tab === 'feed' ? (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                <Chip label={t.common.all} selected={filter === 'all'} onPress={() => setFilter('all')} />
                <Chip label={t.timeline.typeNote} selected={filter === 'note'} onPress={() => setFilter('note')} tone="success" />
                <Chip label={t.timeline.typeFood} selected={filter === 'food'} onPress={() => setFilter('food')} />
                <Chip label={t.timeline.typePlace} selected={filter === 'place'} onPress={() => setFilter('place')} tone="peach" />
                <Chip label={t.timeline.typeMilestone} selected={filter === 'milestone'} onPress={() => setFilter('milestone')} tone="muted" />
              </ScrollView>

              {timelineEntries.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyEmoji}>📖</Text>
                  <Text style={[styles.emptySub, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                    {t.timeline.emptyFeed}
                  </Text>
                </Card>
              ) : (
                <View style={styles.feedList}>
                  {timelineEntries.map((entry) => {
                    const dotColor =
                      entry.kind === 'food'
                        ? colors.primary
                        : entry.kind === 'place'
                        ? colors.peach
                        : entry.kind === 'note'
                        ? colors.success
                        : colors.primaryDark;

                    const badgeText =
                      entry.kind === 'food'
                        ? t.timeline.typeFood
                        : entry.kind === 'place'
                        ? t.timeline.typePlace
                        : entry.kind === 'note'
                        ? t.timeline.typeNote
                        : t.timeline.typeMilestone;

                    return (
                      <View key={entry.id} style={styles.feedItem}>
                        <View style={styles.axisCol}>
                          <View style={[styles.dot, { backgroundColor: dotColor }]} />
                          <View style={[styles.line, { backgroundColor: colors.border }]} />
                        </View>
                        <Pressable
                          onPress={() => {
                            if (entry.kind === 'food') setSelectedFood(entry.raw);
                            else if (entry.kind === 'place') setSelectedPlace(entry.raw);
                            else if (entry.kind === 'note') {
                              setEditingNote(entry.raw);
                              setNoteModalOpen(true);
                            }
                          }}
                          style={[
                            styles.feedCard,
                            {
                              backgroundColor: entry.kind === 'milestone' ? colors.primarySoft : colors.card,
                              borderColor: entry.kind === 'milestone' ? colors.primary : colors.border,
                              borderRadius: radii.lg,
                            },
                          ]}
                        >
                          <View style={styles.feedMetaRow}>
                            <Text style={[styles.feedBadge, { color: dotColor, fontFamily: fonts.bold }]}>
                              {entry.kind === 'milestone'
                                ? `${entry.icon} ${badgeText}`
                                : entry.kind === 'note'
                                ? `${entry.mood} ${badgeText}`
                                : entry.kind === 'food'
                                ? `🍜 ${badgeText}`
                                : `📍 ${badgeText}`}
                            </Text>
                            <Text style={[styles.feedDate, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                              {formatDateVN(entry.date)}
                            </Text>
                          </View>

                          <Text style={[styles.feedTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                            {entry.title}
                          </Text>

                          {entry.kind !== 'milestone' && entry.body ? (
                            <Text
                              style={[styles.feedBody, { color: colors.textSecondary, fontFamily: fonts.medium }]}
                              numberOfLines={3}
                            >
                              {entry.body}
                            </Text>
                          ) : null}

                          {entry.kind !== 'milestone' && entry.image ? (
                            <Image source={{ uri: entry.image }} style={styles.feedImg} resizeMode="cover" />
                          ) : null}

                          {entry.kind !== 'milestone' ? (
                            <View style={styles.noteActions}>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation();
                                  if (entry.kind === 'note') {
                                    setEditingNote(entry.raw);
                                    setNoteModalOpen(true);
                                  } else if (entry.kind === 'food') {
                                    setEditingFood(entry.raw);
                                    setFoodFormOpen(true);
                                  } else if (entry.kind === 'place') {
                                    setEditingPlace(entry.raw);
                                    setPlaceFormOpen(true);
                                  }
                                }}
                                hitSlop={8}
                              >
                                <Ionicons name="create-outline" size={17} color={colors.primaryDark} />
                              </Pressable>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation();
                                  if (entry.kind === 'note') {
                                    setDeletingItem({ kind: 'note', item: entry.raw });
                                  } else if (entry.kind === 'food') {
                                    setDeletingItem({ kind: 'food', item: entry.raw });
                                  } else if (entry.kind === 'place') {
                                    setDeletingItem({ kind: 'place', item: entry.raw });
                                  }
                                }}
                                hitSlop={8}
                              >
                                <Ionicons name="trash-outline" size={17} color={colors.danger} />
                              </Pressable>
                            </View>
                          ) : null}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              )}
            </>
          ) : photos.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🖼️</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                {t.timeline.emptyAlbum}
              </Text>
            </Card>
          ) : (
            <View style={styles.albumWrap}>
              <Text style={[styles.photoCount, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                📸 {t.timeline.photoCount.replace('{count}', String(photos.length))}
              </Text>
              <View style={styles.albumGrid}>
                {photos.map((photo) => (
                  <Pressable
                    key={photo.id}
                    onPress={() => setLightboxPhoto(photo)}
                    style={[
                      styles.photoTile,
                      {
                        width: albumCols,
                        borderColor: colors.border,
                        borderRadius: radii.md,
                      },
                    ]}
                  >
                    <Image source={{ uri: photo.uri }} style={styles.photoImg} resizeMode="cover" />
                    <View style={styles.photoCaptionBar}>
                      <Text style={[styles.photoCaption, { fontFamily: fonts.bold }]} numberOfLines={1}>
                        {photo.caption}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <Modal
        visible={!!lightboxPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxPhoto(null)}
      >
        <Pressable
          style={[styles.lightboxBackdrop, { backgroundColor: 'rgba(15, 5, 10, 0.92)' }]}
          onPress={() => setLightboxPhoto(null)}
        >
          {lightboxPhoto ? (
            <View style={styles.lightboxContent}>
              <Image source={{ uri: lightboxPhoto.uri }} style={styles.lightboxImg} resizeMode="contain" />
              <Text style={[styles.lightboxTitle, { fontFamily: fonts.bold }]}>
                {lightboxPhoto.caption}
              </Text>
              <Text style={[styles.lightboxDate, { fontFamily: fonts.medium }]}>
                {formatDateVN(lightboxPhoto.date)}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </Modal>

      <DiaryNoteModal
        visible={noteModalOpen}
        editingNote={editingNote}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
      />

      <ConfirmModal
        visible={!!deletingItem}
        title={
          deletingItem?.kind === 'food'
            ? t.foods.deleteTitle
            : deletingItem?.kind === 'place'
            ? t.places.deleteTitle
            : t.timeline.deleteNoteTitle
        }
        message={
          deletingItem?.kind === 'food'
            ? t.foods.deleteMsg.replace('{name}', deletingItem.item.name)
            : deletingItem?.kind === 'place'
            ? t.places.deleteMsg.replace('{name}', deletingItem.item.name)
            : t.timeline.deleteNoteMsg.replace(
                '{name}',
                deletingItem?.kind === 'note' ? deletingItem.item.title : ''
              )
        }
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem?.kind === 'note') deleteNote(deletingItem.item.id);
          else if (deletingItem?.kind === 'food') deleteFood(deletingItem.item.id);
          else if (deletingItem?.kind === 'place') deletePlace(deletingItem.item.id);
          setDeletingItem(null);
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
    paddingHorizontal: 11,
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
  filterRow: { gap: 8, paddingVertical: 2 },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 10,
  },
  emptyEmoji: { fontSize: 44 },
  emptySub: { fontSize: 13, textAlign: 'center', maxWidth: 300 },
  feedList: { gap: 4 },
  feedItem: {
    flexDirection: 'row',
    gap: 10,
  },
  axisCol: {
    width: 16,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 14,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  feedCard: {
    flex: 1,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  feedMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feedBadge: { fontSize: 12 },
  feedDate: { fontSize: 11 },
  feedTitle: { fontSize: 16 },
  feedBody: { fontSize: 13, lineHeight: 19 },
  feedImg: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginTop: 4,
  },
  noteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    marginTop: 4,
  },
  albumWrap: { gap: 10 },
  photoCount: { fontSize: 13 },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoTile: {
    aspectRatio: 1,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  photoImg: { width: '100%', height: '100%' },
  photoCaptionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(74, 29, 52, 0.58)',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  photoCaption: { color: '#FFFFFF', fontSize: 11 },
  lightboxBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  lightboxContent: {
    width: '100%',
    maxWidth: 680,
    alignItems: 'center',
    gap: 10,
  },
  lightboxImg: {
    width: '100%',
    height: 420,
    borderRadius: 16,
  },
  lightboxTitle: { color: '#FFFFFF', fontSize: 18, textAlign: 'center' },
  lightboxDate: { color: '#F9A8D4', fontSize: 13 },
});
