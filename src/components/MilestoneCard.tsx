import React, { useEffect, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { formatDateVN, getMilestones } from '@/utils/dateLove';
import { Card } from './ui/Card';

export function MilestoneCard() {
  const { profile } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { lang, t } = useI18n();

  const { milestones, nextMilestone, progress } = getMilestones(profile.startDate);
  const nextLabel = lang === 'vi' ? nextMilestone.labelVi : nextMilestone.labelEn;
  const countdownText =
    nextMilestone.daysRemaining <= 0
      ? t.home.todayMilestone
      : t.home.remainingDays.replace('{count}', String(nextMilestone.daysRemaining));

  const targetPct = Math.round(progress * 100);
  const [fillAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.timing(fillAnim, {
      toValue: targetPct,
      duration: 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [fillAnim, targetPct]);

  const widthInterpolate = fillAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
          <Text style={styles.emoji}>{nextMilestone.icon}</Text>
        </View>
        <View style={styles.titleTexts}>
          <Text style={[styles.eyebrow, { color: colors.textMuted, fontFamily: fonts.bold }]}>
            {t.home.nextMilestone}
          </Text>
          <Text style={[styles.nextTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            {nextLabel}
          </Text>
        </View>
      </View>

      <View style={styles.countdownRow}>
        <View style={[styles.countdownPill, { backgroundColor: colors.primarySoft, borderRadius: radii.full }]}>
          <Text
            style={[styles.countdownText, { color: colors.primaryDark, fontFamily: fonts.bold }]}
            numberOfLines={1}
          >
            {countdownText}
          </Text>
        </View>
        <Text style={[styles.pctText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
          {targetPct}%
        </Text>
      </View>

      <View style={styles.progressSection}>
        <View style={[styles.track, { backgroundColor: colors.bgSecondary, borderRadius: radii.full }]}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: widthInterpolate,
                backgroundColor: colors.primary,
                borderRadius: radii.full,
              },
            ]}
          />
        </View>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: colors.textMuted, fontFamily: fonts.medium }]}>
            {formatDateVN(nextMilestone.targetDate)}
          </Text>
        </View>
      </View>

      <View style={styles.stripSection}>
        <Text style={[styles.stripLabel, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
          {t.home.milestonesTitle}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
        >
          {milestones.map((m) => {
            const label = lang === 'vi' ? m.labelVi : m.labelEn;
            return (
              <View
                key={m.id}
                style={[
                  styles.badge,
                  {
                    backgroundColor: m.achieved ? colors.primarySoft : colors.cardSoft,
                    borderColor: m.achieved ? colors.primary : colors.border,
                    borderRadius: radii.md,
                  },
                ]}
              >
                <View style={styles.badgeTop}>
                  <Text style={styles.badgeEmoji}>{m.icon}</Text>
                  {m.achieved ? (
                    <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  ) : (
                    <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                  )}
                </View>
                <Text
                  style={[
                    styles.badgeTitle,
                    {
                      color: m.achieved ? colors.primaryDark : colors.textSecondary,
                      fontFamily: fonts.bold,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
                <Text style={[styles.badgeDate, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                  {formatDateVN(m.targetDate)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pctText: {
    fontSize: 13,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 22,
  },
  titleTexts: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  nextTitle: {
    fontSize: 17,
    lineHeight: 22,
  },
  countdownPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  countdownText: {
    fontSize: 12,
  },
  progressSection: {
    gap: 6,
  },
  track: {
    height: 10,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  metaText: {
    fontSize: 11,
  },
  stripSection: {
    gap: 8,
  },
  stripLabel: {
    fontSize: 13,
  },
  strip: {
    gap: 10,
    paddingVertical: 2,
  },
  badge: {
    minWidth: 118,
    padding: 12,
    borderWidth: 1,
    gap: 3,
  },
  badgeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  badgeEmoji: {
    fontSize: 16,
  },
  badgeTitle: {
    fontSize: 12,
  },
  badgeDate: {
    fontSize: 10,
  },
});
