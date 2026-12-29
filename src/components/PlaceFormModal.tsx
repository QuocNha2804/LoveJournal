import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { PlaceItem } from '@/types/journal';
import { getTodayISO } from '@/utils/dateLove';
import {
  GeocodeResult,
  reverseGeocodeNominatim,
  searchAddressNominatim,
} from '@/utils/mapLinks';
import { LeafletMap } from './LeafletMap';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { DateInput } from './ui/DateInput';
import { ImageInput } from './ui/ImageInput';
import { StarRating } from './ui/StarRating';

const PRESET_TAGS_VI = ['view đẹp', 'sống ảo', 'lãng mạn', 'cuối tuần', 'du lịch', 'món ruột'];
const PRESET_TAGS_EN = ['cozy', 'photo spot', 'romantic', 'weekend', 'travel', 'favorite'];

interface PlaceFormModalProps {
  visible: boolean;
  editingPlace?: PlaceItem | null;
  defaultWishlist?: boolean;
  onClose: () => void;
}

export function PlaceFormModal({
  visible,
  editingPlace,
  defaultWishlist = false,
  onClose,
}: PlaceFormModalProps) {
  if (!visible) return null;
  return (
    <PlaceFormModalInner
      key={editingPlace ? editingPlace.id : `new_${defaultWishlist ? 'w' : 'v'}`}
      editingPlace={editingPlace}
      defaultWishlist={defaultWishlist}
      onClose={onClose}
    />
  );
}

function PlaceFormModalInner({
  editingPlace,
  defaultWishlist = false,
  onClose,
}: {
  editingPlace?: PlaceItem | null;
  defaultWishlist?: boolean;
  onClose: () => void;
}) {
  const { settings, addPlace, updatePlace, addCustomCategory } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { lang, t } = useI18n();

  const [name, setName] = useState(editingPlace?.name ?? '');
  const [category, setCategory] = useState<string>(editingPlace?.category ?? 'food');
  const [customCatDraft, setCustomCatDraft] = useState('');
  const [address, setAddress] = useState(editingPlace?.address ?? '');
  const [lat, setLat] = useState<number | undefined>(editingPlace ? editingPlace.lat : 10.7769);
  const [lng, setLng] = useState<number | undefined>(editingPlace ? editingPlace.lng : 106.7009);
  const [image, setImage] = useState<string | undefined>(editingPlace?.image);
  const [notes, setNotes] = useState(editingPlace?.notes ?? '');
  const [rating, setRating] = useState(editingPlace?.rating || 5);
  const [visitDate, setVisitDate] = useState(
    editingPlace ? (editingPlace.visitDate ?? '') : defaultWishlist ? '' : getTodayISO()
  );
  const [tags, setTags] = useState<string[]>(editingPlace?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [isFavorite, setIsFavorite] = useState(editingPlace?.isFavorite ?? false);
  const [isWishlist, setIsWishlist] = useState(editingPlace?.isWishlist ?? defaultWishlist);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [searchingAddr, setSearchingAddr] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [focusNonce, setFocusNonce] = useState(0);
  const [error, setError] = useState('');
  const skipNextAutoSearchRef = useRef(false);

  const builtinCategories = [
    { key: 'food', label: t.places.categories.food, icon: 'restaurant-outline' as const },
    { key: 'cafe', label: t.places.categories.cafe, icon: 'cafe-outline' as const },
    { key: 'fun', label: t.places.categories.fun, icon: 'sparkles-outline' as const },
    { key: 'other', label: t.places.categories.other, icon: 'pricetag-outline' as const },
  ];

  useEffect(() => {
    if (skipNextAutoSearchRef.current) {
      skipNextAutoSearchRef.current = false;
      return;
    }
    const q = address.trim();
    if (q.length < 3) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingAddr(true);
      setSearchMessage('');
      const res = await searchAddressNominatim(q);
      if (cancelled) return;
      setSearchResults(res);
      if (res.length === 0) {
        setSearchMessage('Không tìm thấy địa chỉ phù hợp');
      }
      setSearchingAddr(false);
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [address]);

  const handleSearchAddress = async () => {
    const q = address.trim();
    if (q.length < 2) return;
    setSearchingAddr(true);
    setSearchMessage('');
    const res = await searchAddressNominatim(q);
    setSearchResults(res);
    setSearchingAddr(false);
    if (res.length === 0) {
      setSearchMessage('Không tìm thấy địa chỉ phù hợp');
      return;
    }
    const top = res[0];
    setLat(top.lat);
    setLng(top.lng);
    setFocusNonce((n) => n + 1);
  };

  const handlePickFromMap = async (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
    setSearchMessage('');
    const rev = await reverseGeocodeNominatim(nextLat, nextLng);
    if (rev) {
      skipNextAutoSearchRef.current = true;
      setAddress(rev);
    }
  };

  const handleAddCustomCategory = () => {
    const clean = customCatDraft.trim();
    if (!clean) return;
    addCustomCategory(clean);
    setCategory(clean);
    setCustomCatDraft('');
  };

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
      setError(t.places.validationName);
      return;
    }
    const payload = {
      name: name.trim(),
      category,
      address: address.trim() || undefined,
      lat,
      lng,
      image,
      notes: notes.trim() || undefined,
      rating,
      visitDate: visitDate.trim() || undefined,
      tags,
      isFavorite,
      isWishlist,
    };
    if (editingPlace) {
      updatePlace(editingPlace.id, payload);
    } else {
      addPlace(payload);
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
              {editingPlace ? t.places.formEditTitle : t.places.formAddTitle}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.places.nameLabel} *
              </Text>
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (error) setError('');
                }}
                placeholder={t.places.namePlaceholder}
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

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.places.categoryLabel}
              </Text>
              <View style={styles.chipWrap}>
                {builtinCategories.map((c) => (
                  <Chip
                    key={c.key}
                    label={c.label}
                    icon={c.icon}
                    selected={category === c.key}
                    onPress={() => setCategory(c.key)}
                  />
                ))}
                {settings.customCategories.map((cat) => (
                  <Chip
                    key={cat}
                    label={cat}
                    selected={category === cat}
                    onPress={() => setCategory(cat)}
                  />
                ))}
              </View>
              <View style={styles.inlineRow}>
                <TextInput
                  value={customCatDraft}
                  onChangeText={setCustomCatDraft}
                  onSubmitEditing={handleAddCustomCategory}
                  placeholder={t.places.customCategoryPlaceholder}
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
                  onPress={handleAddCustomCategory}
                  style={[styles.iconBtn, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}
                >
                  <Ionicons name="add" size={20} color={colors.primaryDark} />
                </Pressable>
              </View>
            </View>

            <View>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.places.addressLabel}
              </Text>
              <View style={styles.inlineRow}>
                <TextInput
                  value={address}
                  onChangeText={(text) => {
                    setAddress(text);
                    if (text.trim().length < 3) {
                      setSearchResults([]);
                      setSearchMessage('');
                    }
                  }}
                  onSubmitEditing={() => void handleSearchAddress()}
                  returnKeyType="search"
                  placeholder={t.places.addressPlaceholder}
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
                  onPress={() => void handleSearchAddress()}
                  accessibilityLabel={t.places.searchAddress}
                  style={[styles.iconBtn, { backgroundColor: colors.primary, borderRadius: radii.md }]}
                >
                  {searchingAddr ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Ionicons name="search" size={18} color={colors.white} />
                  )}
                </Pressable>
              </View>
              {searchMessage ? (
                <Text style={[styles.hint, { color: colors.textMuted, fontFamily: fonts.medium, marginTop: 6, marginBottom: 0 }]}>
                  {searchMessage}
                </Text>
              ) : null}
              {searchResults.length > 0 ? (
                <View style={[styles.resultsBox, { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md }]}>
                  {searchResults.map((r, i) => (
                    <Pressable
                      key={`${r.lat}_${r.lng}_${i}`}
                      onPress={() => {
                        skipNextAutoSearchRef.current = true;
                        setAddress(r.displayName);
                        setLat(r.lat);
                        setLng(r.lng);
                        setFocusNonce((n) => n + 1);
                        setSearchResults([]);
                        setSearchMessage('');
                      }}
                      style={[
                        styles.resultItem,
                        i < searchResults.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                      ]}
                    >
                      <Ionicons name="location-outline" size={16} color={colors.primary} />
                      <Text
                        style={[styles.resultText, { color: colors.text, fontFamily: fonts.medium }]}
                        numberOfLines={2}
                      >
                        {r.displayName}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <View>
              <Text style={[styles.hint, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                📍 {t.places.mapPickerHint}
              </Text>
              <View style={[styles.mapWrap, { borderColor: colors.border }]}>
                <LeafletMap
                  mode="picker"
                  height={220}
                  selectedLat={lat}
                  selectedLng={lng}
                  focusNonce={focusNonce}
                  onPickLocation={handlePickFromMap}
                />
              </View>
              {typeof lat === 'number' && typeof lng === 'number' ? (
                <Text style={[styles.coords, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  {t.places.coordsLabel}: {lat.toFixed(5)}, {lng.toFixed(5)}
                </Text>
              ) : null}
            </View>

            <ImageInput label={t.common.photo} value={image} onChange={setImage} />

            <View style={styles.ratingRow}>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold, marginBottom: 0 }]}>
                {t.common.rating}
              </Text>
              <StarRating value={rating} onChange={setRating} size={26} />
            </View>

            <DateInput
              label={`${t.places.visitDateLabel} (${t.common.optional})`}
              value={visitDate}
              onChange={setVisitDate}
            />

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
                    <Chip key={tag} label={tag} selected onRemove={() => toggleTag(tag)} />
                  ))}
              </View>
              <View style={styles.inlineRow}>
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
                  style={[styles.iconBtn, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}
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
                placeholder={t.places.notesPlaceholder}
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
                  ❤️ {t.places.favoriteSwitch}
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
                  ✨ {t.places.wishlistSwitch}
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
            <Button title={t.common.save} icon="location" onPress={handleSave} style={styles.flex1} />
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
    maxWidth: 600,
    maxHeight: '94%',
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
  hint: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsBox: {
    marginTop: 6,
    borderWidth: 1,
    overflow: 'hidden',
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
  },
  resultText: {
    flex: 1,
    fontSize: 12,
  },
  mapWrap: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  coords: {
    fontSize: 11,
    marginTop: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
