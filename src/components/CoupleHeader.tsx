import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/store/AuthContext';
import { useJournal } from '@/store/JournalContext';
import { calculateLoveDuration, formatDateVN } from '@/utils/dateLove';
import { getSoftShadow } from '@/theme/tokens';
import { FloatingHearts } from './ui/FloatingHearts';

function AvatarCircle({
  name,
  uri,
  accent,
}: {
  name: string;
  uri?: string;
  accent: string;
}) {
  const { colors, fonts } = useTheme();
  const initial = (name.trim()[0] || '♥').toUpperCase();

  return (
    <View
      style={[
        styles.avatarRing,
        {
          borderColor: accent,
          backgroundColor: colors.primarySoft,
        },
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={styles.avatarImg} resizeMode="cover" />
      ) : (
        <Text style={[styles.avatarInitial, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
          {initial}
        </Text>
      )}
    </View>
  );
}

export function CoupleHeader({ onEditPress }: { onEditPress?: () => void }) {
  const { profile } = useJournal();
  const { syncStatus, coupleId } = useAuth();
  const { colors, fonts, isDark, radii } = useTheme();
  const { t } = useI18n();
  const router = useRouter();

  const [now, setNow] = useState(() => new Date());
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.15,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const duration = calculateLoveDuration(profile.startDate, now);
  const nameA = profile.partnerAName || 'Bạn';
  const nameB = profile.partnerBName || 'Người ấy';

  const summaryParts: string[] = [];
  if (duration.years > 0) summaryParts.push(`${duration.years} ${t.home.years}`);
  if (duration.months > 0) summaryParts.push(`${duration.months} ${t.home.months}`);
  if (duration.years > 0 || duration.months > 0) {
    summaryParts.push(`${duration.remainingDays} ${t.home.days}`);
  }

  return (
    <View
      style={[
        styles.hero,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: radii.lg,
        },
        getSoftShadow(isDark, 'md'),
      ]}
    >
      <View style={styles.heartsLayer} pointerEvents="none">
        <FloatingHearts />
      </View>

      <View style={styles.topRow}>
        <View style={styles.eyebrowWrap}>
          <Ionicons name="sparkles" size={13} color={colors.primary} />
          <Text
            style={[styles.eyebrowText, { color: colors.primaryDark, fontFamily: fonts.bold }]}
          >
            {t.appName}
          </Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => router.push('/couple-sync')}
            accessibilityLabel={t.cloud.title}
            hitSlop={6}
            style={({ pressed }) => [
              styles.editCircle,
              {
                backgroundColor: coupleId ? colors.successSoft : colors.bgSecondary,
                borderColor: coupleId ? colors.success : colors.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <Ionicons
              name={
                syncStatus === 'synced'
                  ? 'cloud-done-outline'
                  : syncStatus === 'syncing'
                  ? 'cloud-upload-outline'
                  : syncStatus === 'error'
                  ? 'cloud-offline-outline'
                  : 'cloud-outline'
              }
              size={17}
              color={
                syncStatus === 'synced'
                  ? colors.success
                  : syncStatus === 'error'
                  ? colors.danger
                  : colors.primaryDark
              }
            />
          </Pressable>
          {onEditPress ? (
            <Pressable
              onPress={onEditPress}
              accessibilityLabel={t.home.editProfile}
              hitSlop={6}
              style={({ pressed }) => [
                styles.editCircle,
                {
                  backgroundColor: colors.bgSecondary,
                  borderColor: colors.border,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Ionicons name="create-outline" size={17} color={colors.primaryDark} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.coupleRow}>
        <View style={styles.partnerCol}>
          <AvatarCircle name={nameA} uri={profile.partnerAAvatar} accent={colors.primary} />
          <Text
            style={[styles.partnerName, { color: colors.text, fontFamily: fonts.display }]}
          >
            {nameA}
          </Text>
        </View>

        <View style={styles.heartCenter}>
          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <View style={[styles.heartBadge, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="heart" size={24} color={colors.primary} />
            </View>
          </Animated.View>
          <Text style={[styles.sinceText, { color: colors.textMuted, fontFamily: fonts.semibold }]}>
            {formatDateVN(profile.startDate)}
          </Text>
        </View>

        <View style={styles.partnerCol}>
          <AvatarCircle name={nameB} uri={profile.partnerBAvatar} accent={colors.peach} />
          <Text
            style={[styles.partnerName, { color: colors.text, fontFamily: fonts.display }]}
          >
            {nameB}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.counterBox,
          {
            backgroundColor: colors.bgSecondary,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.lovedPrefix, { color: colors.textMuted, fontFamily: fonts.bold }]}>
          {t.home.lovedForPrefix.toUpperCase()}
        </Text>

        <View style={styles.daysHeroRow}>
          <Text style={[styles.bigDays, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
            {duration.totalDays}
          </Text>
          <Text style={[styles.unitLabel, { color: colors.text, fontFamily: fonts.bold }]}>
            {t.home.days}
          </Text>
        </View>

        <View style={[styles.hairline, { backgroundColor: colors.border }]} />

        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={[styles.metricValue, { color: colors.text, fontFamily: fonts.bold }]}>
              {duration.hours}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.home.hours}
            </Text>
          </View>
          <View style={[styles.metricDot, { backgroundColor: colors.border }]} />
          <View style={styles.metricItem}>
            <Text style={[styles.metricValue, { color: colors.text, fontFamily: fonts.bold }]}>
              {duration.minutes}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.home.minutes}
            </Text>
          </View>
          {summaryParts.length > 0 ? (
            <>
              <View style={[styles.metricDot, { backgroundColor: colors.border }]} />
              <Text
                style={[styles.summaryText, { color: colors.textSecondary, fontFamily: fonts.semibold }]}
              >
                {summaryParts.join(' ')}
              </Text>
            </>
          ) : null}
        </View>
      </View>

      {profile.coupleBio ? (
        <Text style={[styles.bio, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
          “{profile.coupleBio}”
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderWidth: 1,
    padding: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heartsLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  eyebrowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 12,
  },
  eyebrowText: {
    fontSize: 12,
    letterSpacing: 0.6,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coupleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 6,
    marginBottom: 18,
  },
  partnerCol: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontSize: 22,
  },
  partnerName: {
    fontSize: 23,
    lineHeight: 29,
    textAlign: 'center',
  },
  heartCenter: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  heartBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sinceText: {
    fontSize: 11,
    marginTop: 6,
  },
  counterBox: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  lovedPrefix: {
    fontSize: 11,
    letterSpacing: 1.2,
  },
  daysHeroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  bigDays: {
    fontSize: 44,
    lineHeight: 50,
  },
  unitLabel: {
    fontSize: 18,
  },
  hairline: {
    width: '84%',
    height: 1,
    opacity: 0.55,
    marginVertical: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 2,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metricValue: {
    fontSize: 14,
  },
  metricLabel: {
    fontSize: 12,
  },
  metricDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  summaryText: {
    fontSize: 12,
  },
  bio: {
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 14,
  },
});
