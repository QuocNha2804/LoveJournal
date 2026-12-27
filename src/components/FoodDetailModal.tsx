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

interface FoodDetailModalProps {
  food: FoodItem | null;
  onClose: () => void;
  onEdit: (food: FoodItem) => void;
  onOpenPlace?: (place: PlaceItem) => void;
}

export function FoodDetailModal({
  food,
  onClose,
  onEdit,
  onOpenPlace,
}: FoodDetailModalProps) {
  const { foods, places, deleteFood, toggleFoodFavorite, markFoodTried } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const liveFood = food ? (foods.find((f) => f.id === food.id) ?? food) : null;
  if (!liveFood) return null;

  const handleClose = () => {
    setSuccessMsg(null);
    onClose();
  };

  const linkedPlace = liveFood.placeId ? places.find((p) => p.id === liveFood.placeId) : undefined;

  return (
    <Modal visible={!!liveFood} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={handleClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.dialog, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.heroWrap}>
              {liveFood.image ? (
                <Image source={{ uri: liveFood.image }} style={styles.heroImg} resizeMode="cover" />
              ) : (
                <View style={[styles.heroPlaceholder, { backgroundColor: colors.primarySoft }]}>
                  <Text style={styles.placeholderEmoji}>🍜</Text>
                </View>
              )}
              <Pressable
                onPress={handleClose}
                style={[styles.closeFloating, { backgroundColor: colors.card }]}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
              <Pressable
                onPress={() => toggleFoodFavorite(liveFood.id)}
                style={[styles.favFloating, { backgroundColor: colors.card }]}
              >
                <Ionicons
                  name={liveFood.isFavorite ? 'heart' : 'heart-outline'}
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
                {liveFood.isWishlist ? (
                  <Chip label={t.common.wishlist} tone="peach" icon="sparkles" />
                ) : (
                  <Chip label={t.common.tried} tone="success" icon="checkmark-circle" />
                )}
                {liveFood.date ? (
                  <Chip label={formatDateVN(liveFood.date)} tone="muted" icon="calendar-outline" />
                ) : null}
              </View>

              <Text style={[styles.name, { color: colors.text, fontFamily: fonts.bold }]}>
                {liveFood.name}
              </Text>

              <StarRating value={liveFood.rating} readonly size={20} />

              {liveFood.tags.length > 0 ? (
                <View style={styles.tagsWrap}>
                  {liveFood.tags.map((tag) => (
                    <Chip key={tag} label={`#${tag}`} />
                  ))}
                </View>
              ) : null}

              {liveFood.notes ? (
                <View style={[styles.notesBox, { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md }]}>
                  <Text style={[styles.notes, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    {liveFood.notes}
                  </Text>
                </View>
              ) : null}

              {linkedPlace ? (
                <Pressable
                  onPress={() => {
                    handleClose();
                    onOpenPlace?.(linkedPlace);
                  }}
                  style={[styles.placeCard, { backgroundColor: colors.bgSecondary, borderColor: colors.border, borderRadius: radii.md }]}
                >
                  <Ionicons name="location" size={20} color={colors.primary} />
                  <View style={styles.placeInfo}>
                    <Text style={[styles.placeEyebrow, { color: colors.textMuted, fontFamily: fonts.semibold }]}>
                      {t.foods.atPlace}
                    </Text>
                    <Text style={[styles.placeName, { color: colors.text, fontFamily: fonts.bold }]}>
                      {linkedPlace.name}
                    </Text>
                  </View>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      void openGoogleMapsDirections(linkedPlace);
                    }}
                    style={[styles.dirIcon, { backgroundColor: colors.primary }]}
                  >
                    <Ionicons name="navigate" size={14} color={colors.white} />
                  </Pressable>
                </Pressable>
              ) : null}

              <View style={styles.actionGroup}>
                {liveFood.isWishlist ? (
                  <Button
                    title={t.common.markDone}
                    variant="outline"
                    size="md"
                    icon="checkmark-circle-outline"
                    onPress={() => {
                      markFoodTried(liveFood.id);
                      setSuccessMsg(t.foods.triedSuccess.replace('{name}', liveFood.name));
                    }}
                    fullWidth
                  />
                ) : null}

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => {
                      handleClose();
                      onEdit(liveFood);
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
        title={t.foods.deleteTitle}
        message={t.foods.deleteMsg.replace('{name}', liveFood.name)}
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteFood(liveFood.id);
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
    height: 220,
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
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  placeInfo: {
    flex: 1,
  },
  placeEyebrow: {
    fontSize: 11,
  },
  placeName: {
    fontSize: 14,
  },
  dirIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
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
