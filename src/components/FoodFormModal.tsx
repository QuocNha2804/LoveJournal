import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { FoodItem } from '@/types/journal';
import { getTodayISO } from '@/utils/dateLove';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { DateInput } from './ui/DateInput';
import { ImageInput } from './ui/ImageInput';
import { StarRating } from './ui/StarRating';

const PRESET_TAGS_VI = ['món ruột', 'lần đầu đi ăn', 'món tự nấu', 'ăn vặt', 'hẹn hò', 'cuối tuần'];
const PRESET_TAGS_EN = ['favorite', 'first date', 'homemade', 'snack', 'date night', 'weekend'];

interface FoodFormModalProps {
  visible: boolean;
  editingFood?: FoodItem | null;
  defaultWishlist?: boolean;
  onClose: () => void;
}

export function FoodFormModal({
  visible,
  editingFood,
  defaultWishlist = false,
  onClose,
}: FoodFormModalProps) {
  if (!visible) return null;
  return (
    <FoodFormModalInner
      key={editingFood ? editingFood.id : `new_${defaultWishlist ? 'w' : 't'}`}
      editingFood={editingFood}
      defaultWishlist={defaultWishlist}
      onClose={onClose}
    />
  );
}

function FoodFormModalInner({
  editingFood,
  defaultWishlist = false,
  onClose,
}: {
  editingFood?: FoodItem | null;
  defaultWishlist?: boolean;
  onClose: () => void;
}) {
  const { places, addFood, updateFood } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { lang, t } = useI18n();

  const [name, setName] = useState(editingFood?.name ?? '');
  const [image, setImage] = useState<string | undefined>(editingFood?.image);
  const [notes, setNotes] = useState(editingFood?.notes ?? '');
  const [rating, setRating] = useState(editingFood?.rating || 5);
  const [date, setDate] = useState(
    editingFood ? (editingFood.date ?? getTodayISO()) : defaultWishlist ? '' : getTodayISO()
  );
  const [tags, setTags] = useState<string[]>(editingFood?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [placeId, setPlaceId] = useState<string | undefined>(editingFood?.placeId);
  const [isFavorite, setIsFavorite] = useState(editingFood?.isFavorite ?? false);
  const [isWishlist, setIsWishlist] = useState(editingFood?.isWishlist ?? defaultWishlist);
  const [error, setError] = useState('');

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const handleAddTag = () => {
    const clean = tagDraft.trim();
    if (!clean) return;
    if (!tags.includes(clean)) setTags((prev) => [...prev, clean]);
    setTagDraft('');
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError(t.foods.validationName);
      return;
    }
    const payload = {
      name: name.trim(),
      image,
      notes: notes.trim() || undefined,
      rating,
      date: date.trim() || undefined,
      tags,
      placeId,
      isFavorite,
      isWishlist,
    };
    if (editingFood) {
      updateFood(editingFood.id, payload);
    } else {
      addFood(payload);
    }
    onClose();
  };

  const presets = lang === 'vi' ? PRESET_TAGS_VI : PRESET_TAGS_EN;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
      >
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
              {editingFood ? t.foods.formEditTitle : t.foods.formAddTitle}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.foods.nameLabel} *
              </Text>
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (error) setError('');
                }}
                placeholder={t.foods.namePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                    color: colors.text,
                    fontFamily: fonts.medium,
                  },
                ]}
              />
            </View>

            <ImageInput label={t.common.photo} value={image} onChange={setImage} />

            <View style={styles.ratingRow}>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold, marginBottom: 0 }]}>
                {t.common.rating}
              </Text>
              <StarRating value={rating} onChange={setRating} size={26} />
            </View>

            <DateInput label={`${t.foods.dateLabel} (${t.common.optional})`} value={date} onChange={setDate} />

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.foods.linkedPlace}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                <Chip
                  label={t.foods.noPlace}
                  selected={!placeId}
                  onPress={() => setPlaceId(undefined)}
                  tone="muted"
                />
                {places.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.name}
                    icon="location-outline"
                    selected={placeId === p.id}
                    onPress={() => setPlaceId(p.id)}
                  />
                ))}
              </ScrollView>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.common.tags}
              </Text>
              <View style={styles.chipWrap}>
                {presets.map((tag) => (
                  <Chip
                    key={tag}
                    label={tag}
                    selected={tags.includes(tag)}
                    onPress={() => toggleTag(tag)}
                  />
                ))}
                {tags
                  .filter((tag) => !presets.includes(tag))
                  .map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      selected
                      onRemove={() => toggleTag(tag)}
                    />
                  ))}
              </View>
              <View style={styles.tagAddRow}>
                <TextInput
                  value={tagDraft}
                  onChangeText={setTagDraft}
                  onSubmitEditing={handleAddTag}
                  placeholder={t.common.addTag}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    styles.flex1,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      borderRadius: radii.md,
                      color: colors.text,
                      fontFamily: fonts.medium,
                    },
                  ]}
                />
                <Pressable
                  onPress={handleAddTag}
                  style={[styles.addTagBtn, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}
                >
                  <Ionicons name="add" size={20} color={colors.primaryDark} />
                </Pressable>
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.common.notes}
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={t.foods.notesPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                    color: colors.text,
                    fontFamily: fonts.medium,
                  },
                ]}
              />
            </View>

            <View style={[styles.switchBox, { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md }]}>
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text, fontFamily: fonts.semibold }]}>
                  ❤️ {t.foods.favoriteSwitch}
                </Text>
                <Switch
                  value={isFavorite}
                  onValueChange={setIsFavorite}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                />
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text, fontFamily: fonts.semibold }]}>
                  ✨ {t.foods.wishlistSwitch}
                </Text>
                <Switch
                  value={isWishlist}
                  onValueChange={setIsWishlist}
                  trackColor={{ false: colors.border, true: colors.peach }}
                  thumbColor={colors.white}
                />
              </View>
            </View>

            {error ? (
              <Text style={[styles.error, { color: colors.danger, fontFamily: fonts.semibold }]}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Button title={t.common.cancel} variant="secondary" onPress={onClose} style={styles.flex1} />
            <Button title={t.common.save} icon="heart" onPress={handleSave} style={styles.flex1} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
  },
  body: {
    padding: 20,
    gap: 14,
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 84,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  tagAddRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addTagBtn: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchBox: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchLabel: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  divider: {
    height: 1,
  },
  error: {
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
  },
  flex1: {
    flex: 1,
  },
});
