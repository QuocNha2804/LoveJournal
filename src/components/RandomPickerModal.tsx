import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { getSoftShadow } from '@/theme/tokens';
import { FoodItem, PlaceItem } from '@/types/journal';
import { openGoogleMapsDirections } from '@/utils/mapLinks';
import { Button } from './ui/Button';
import { StarRating } from './ui/StarRating';

interface RandomPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenFood?: (food: FoodItem) => void;
  onOpenPlace?: (place: PlaceItem) => void;
}

export function RandomPickerModal({
  visible,
  onClose,
  onOpenFood,
  onOpenPlace,
}: RandomPickerModalProps) {
  const { foods, places } = useJournal();
  const { colors, fonts, isDark, radii } = useTheme();
  const { t } = useI18n();

  const [mode, setMode] = useState<'food' | 'place'>('food');
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [currentFood, setCurrentFood] = useState<FoodItem | null>(null);
  const [currentPlace, setCurrentPlace] = useState<PlaceItem | null>(null);
  const [winnerReady, setWinnerReady] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const pool =
    mode === 'food'
      ? foods.filter((f) => (onlyWishlist ? f.isWishlist : true))
      : places.filter((p) => (onlyWishlist ? p.isWishlist : true));

  const startSpin = () => {
    if (pool.length === 0 || spinning) return;
    setSpinning(true);
    setWinnerReady(false);

    let ticks = 0;
    const maxTicks = Math.min(18, Math.max(10, pool.length * 3));
    timerRef.current = setInterval(() => {
      const idx = Math.floor(Math.random() * pool.length);
      if (mode === 'food') {
        setCurrentFood(pool[idx] as FoodItem);
        setCurrentPlace(null);
      } else {
        setCurrentPlace(pool[idx] as PlaceItem);
        setCurrentFood(null);
      }
      ticks += 1;
      if (ticks >= maxTicks) {
        if (timerRef.current) clearInterval(timerRef.current);
        setSpinning(false);
        setWinnerReady(true);
      }
    }, 85);
  };

  const resetMode = (next: 'food' | 'place') => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSpinning(false);
    setWinnerReady(false);
    setCurrentFood(null);
    setCurrentPlace(null);
    setMode(next);
  };

  const activeItem = mode === 'food' ? currentFood : currentPlace;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.dialog,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radii.lg,
            },
            getSoftShadow(isDark, 'lg'),
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
              {t.random.title}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={[styles.segment, { backgroundColor: colors.bgSecondary, borderRadius: radii.full }]}>
            <Pressable
              onPress={() => resetMode('food')}
              style={[
                styles.segBtn,
                mode === 'food' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons
                name="restaurant"
                size={15}
                color={mode === 'food' ? colors.white : colors.textSecondary}
              />
              <Text
                style={[
                  styles.segText,
                  {
                    color: mode === 'food' ? colors.white : colors.textSecondary,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {t.random.foodMode}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => resetMode('place')}
              style={[
                styles.segBtn,
                mode === 'place' && { backgroundColor: colors.primary, borderRadius: radii.full },
              ]}
            >
              <Ionicons
                name="location"
                size={15}
                color={mode === 'place' ? colors.white : colors.textSecondary}
              />
              <Text
                style={[
                  styles.segText,
                  {
                    color: mode === 'place' ? colors.white : colors.textSecondary,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {t.random.placeMode}
              </Text>
            </Pressable>
          </View>

          <View style={styles.wishRow}>
            <Text style={[styles.wishLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
              {t.random.onlyWishlist}
            </Text>
            <Switch
              value={onlyWishlist}
              onValueChange={(v) => {
                setOnlyWishlist(v);
                setWinnerReady(false);
                setCurrentFood(null);
                setCurrentPlace(null);
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          {pool.length === 0 ? (
            <View style={[styles.emptyBox, { backgroundColor: colors.bgSecondary, borderRadius: radii.md }]}>
              <Text style={styles.emptyEmoji}>💭</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {t.random.emptyPool}
              </Text>
            </View>
          ) : activeItem ? (
            <View
              style={[
                styles.resultCard,
                {
                  backgroundColor: colors.cardSoft,
                  borderColor: winnerReady ? colors.primary : colors.border,
                  borderRadius: radii.md,
                },
              ]}
            >
              {winnerReady ? (
                <View style={[styles.winnerBadge, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.winnerText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                    {t.random.winnerBadge}
                  </Text>
                </View>
              ) : null}
              {activeItem.image ? (
                <Image
                  source={{ uri: activeItem.image }}
                  style={[styles.resultImg, { borderRadius: radii.md }]}
                  resizeMode="cover"
                />
              ) : null}
              <Text style={[styles.resultName, { color: colors.text, fontFamily: fonts.bold }]}>
                {activeItem.name}
              </Text>
              <StarRating value={activeItem.rating} readonly size={16} />
              {mode === 'place' && currentPlace?.address ? (
                <Text
                  style={[styles.resultSub, { color: colors.textMuted, fontFamily: fonts.medium }]}
                  numberOfLines={2}
                >
                  {currentPlace.address}
                </Text>
              ) : null}
              {winnerReady ? (
                <View style={styles.winnerActions}>
                  <Button
                    title={t.common.details}
                    size="sm"
                    variant="secondary"
                    icon="eye-outline"
                    onPress={() => {
                      onClose();
                      if (mode === 'food' && currentFood) onOpenFood?.(currentFood);
                      if (mode === 'place' && currentPlace) onOpenPlace?.(currentPlace);
                    }}
                    style={styles.flexBtn}
                  />
                  {mode === 'place' && currentPlace ? (
                    <Button
                      title={t.common.directions}
                      size="sm"
                      icon="navigate-outline"
                      onPress={() => void openGoogleMapsDirections(currentPlace)}
                      style={styles.flexBtn}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : (
            <View style={[styles.emptyBox, { backgroundColor: colors.bgSecondary, borderRadius: radii.md }]}>
              <Text style={styles.emptyEmoji}>{mode === 'food' ? '🍜' : '📍'}</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                {pool.length} {mode === 'food' ? t.home.statFoods.toLowerCase() : t.home.statPlaces.toLowerCase()}
              </Text>
            </View>
          )}

          <Button
            title={
              spinning
                ? t.random.spinning
                : winnerReady
                ? t.random.spinAgain
                : t.random.spinButton
            }
            onPress={startSpin}
            disabled={pool.length === 0 || spinning}
            loading={spinning}
            size="lg"
            fullWidth
            icon="dice-outline"
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    padding: 20,
    borderWidth: 1,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 30,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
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
  segText: {
    fontSize: 13,
  },
  wishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wishLabel: {
    fontSize: 13,
  },
  emptyBox: {
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  resultCard: {
    padding: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 8,
  },
  winnerBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  winnerText: {
    fontSize: 12,
  },
  resultImg: {
    width: '100%',
    height: 150,
  },
  resultName: {
    fontSize: 18,
    textAlign: 'center',
  },
  resultSub: {
    fontSize: 12,
    textAlign: 'center',
  },
  winnerActions: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
});
