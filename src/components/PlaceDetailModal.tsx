import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { FoodItem, PlaceItem } from '@/types/journal';
import { formatDateVN } from '@/utils/dateLove';
import { openGoogleMapsDirections } from '@/utils/mapLinks';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { ConfirmModal } from './ui/ConfirmModal';
import { StarRating } from './ui/StarRating';

interface PlaceDetailModalProps {
  place: PlaceItem | null;
  onClose: () => void;
  onEdit: (place: PlaceItem) => void;
  onOpenFood?: (food: FoodItem) => void;
}

export function PlaceDetailModal({
  place,
  onClose,
  onEdit,
  onOpenFood,
}: PlaceDetailModalProps) {
  const { places, foods, deletePlace, togglePlaceFavorite, markPlaceVisited } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const livePlace = place ? (places.find((p) => p.id === place.id) ?? place) : null;
  if (!livePlace) return null;

  const handleClose = () => {
    setSuccessMsg(null);
    onClose();
  };

  const categoryLabel =
    (t.places.categories as Record<string, string>)[livePlace.category] ?? livePlace.category;
  const linkedFoods = foods.filter((f) => f.placeId === livePlace.id);

  return (
    <Modal visible={!!livePlace} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={handleClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.dialog, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.heroWrap}>
              {livePlace.image ? (
                <Image source={{ uri: livePlace.image }} style={styles.heroImg} resizeMode="cover" />
              ) : (
                <View style={[styles.heroPlaceholder, { backgroundColor: colors.primarySoft }]}>
                  <Text style={styles.placeholderEmoji}>📍</Text>
                </View>
              )}
              <Pressable
                onPress={handleClose}
                style={[styles.closeFloating, { backgroundColor: colors.card }]}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={() => togglePlaceFavorite(livePlace.id)}
                style={[styles.favFloating, { backgroundColor: colors.card }]}
              >
                <Ionicons
                  name={livePlace.isFavorite ? 'heart' : 'heart-outline'}
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            </View>

            <View style={styles.content}>
              {successMsg ? (
                <View
                  style={[
                    styles.successBanner,
                    { backgroundColor: colors.successSoft, borderColor: colors.success, borderRadius: radii.md },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={[styles.successText, { color: colors.success, fontFamily: fonts.bold }]}>
                    {successMsg}
                  </Text>
                </View>
              ) : null}

              <View style={styles.badgesRow}>
                <Chip label={categoryLabel} icon="pricetag-outline" />
                {livePlace.isWishlist ? (
                  <Chip label={t.common.wishlist} tone="peach" icon="sparkles" />
                ) : (
                  <Chip label={t.common.visited} tone="success" icon="checkmark-circle" />
                )}
                {livePlace.visitDate ? (
                  <Chip label={formatDateVN(livePlace.visitDate)} tone="muted" icon="calendar-outline" />
                ) : null}
              </View>

              <Text style={[styles.name, { color: colors.text, fontFamily: fonts.bold }]}>
                {livePlace.name}
              </Text>

              <StarRating value={livePlace.rating} readonly size={20} />

              {livePlace.address ? (
                <View style={styles.addressRow}>
                  <Ionicons name="location" size={16} color={colors.primary} />
                  <Text style={[styles.address, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    {livePlace.address}
                  </Text>
                </View>
              ) : null}

              {livePlace.tags.length > 0 ? (
                <View style={styles.tagsWrap}>
                  {livePlace.tags.map((tag) => (
                    <Chip key={tag} label={`#${tag}`} />
                  ))}
                </View>
              ) : null}

              {livePlace.notes ? (
                <View style={[styles.notesBox, { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md }]}>
                  <Text style={[styles.notes, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    {livePlace.notes}
                  </Text>
                </View>
              ) : null}

              {linkedFoods.length > 0 ? (
                <View style={styles.linkedSection}>
                  <Text style={[styles.linkedTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                    {t.places.linkedFoods} ({linkedFoods.length})
                  </Text>
                  <View style={styles.linkedList}>
                    {linkedFoods.map((f) => (
                      <Pressable
                        key={f.id}
                        onPress={() => {
                          handleClose();
                          onOpenFood?.(f);
                        }}
                        style={[styles.linkedItem, { backgroundColor: colors.bgSecondary, borderColor: colors.border, borderRadius: radii.md }]}
                      >
                        <Text style={[styles.linkedName, { color: colors.text, fontFamily: fonts.semibold }]}>
                          🍜 {f.name}
                        </Text>
                        <Text style={[styles.linkedStars, { color: colors.star, fontFamily: fonts.bold }]}>
                          {'★'.repeat(f.rating)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.actionGroup}>
                <Button
                  title={t.common.directions}
                  size="md"
                  icon="navigate-outline"
                  onPress={() => void openGoogleMapsDirections(livePlace)}
                  fullWidth
                />

                {livePlace.isWishlist ? (
                  <Button
                    title={t.common.markDone}
                    variant="outline"
                    size="md"
                    icon="checkmark-circle-outline"
                    onPress={() => {
                      markPlaceVisited(livePlace.id);
                      setSuccessMsg(t.places.visitedSuccess.replace('{name}', livePlace.name));
                    }}
                    fullWidth
                  />
                ) : null}

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => {
                      handleClose();
                      onEdit(livePlace);
                    }}
                    style={({ pressed }) => [
                      styles.secondaryActionBtn,
                      {
                        backgroundColor: colors.primarySoft,
                        borderRadius: radii.full,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Ionicons name="create-outline" size={16} color={colors.primaryDark} />
                    <Text
                      style={[
                        styles.secondaryActionText,
                        { color: colors.primaryDark, fontFamily: fonts.bold },
                      ]}
                    >
                      {t.common.edit}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setConfirmDelete(true)}
                    style={({ pressed }) => [
                      styles.secondaryActionBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderRadius: radii.full,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    <Text
                      style={[
                        styles.secondaryActionText,
                        { color: colors.danger, fontFamily: fonts.bold },
                      ]}
                    >
                      {t.common.delete}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>

      <ConfirmModal
        visible={confirmDelete}
        title={t.places.deleteTitle}
        message={t.places.deleteMsg.replace('{name}', livePlace.name)}
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deletePlace(livePlace.id);
          handleClose();
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroWrap: {
    position: 'relative',
    width: '100%',
    height: 210,
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 64,
  },
  closeFloating: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favFloating: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    gap: 12,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  successText: {
    flex: 1,
    fontSize: 13,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  name: {
    fontSize: 22,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  address: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  notesBox: {
    padding: 12,
    borderWidth: 1,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
  linkedSection: {
    gap: 8,
    marginTop: 4,
  },
  linkedTitle: {
    fontSize: 14,
  },
  linkedList: {
    gap: 6,
  },
  linkedItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  linkedName: {
    fontSize: 13,
    flex: 1,
  },
  linkedStars: {
    fontSize: 12,
    marginLeft: 8,
  },
  actionGroup: {
    gap: 10,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  secondaryActionText: {
    fontSize: 13,
  },
});
