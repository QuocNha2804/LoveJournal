import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useJournal } from '@/store/JournalContext';
import { getTodayISO } from '@/utils/dateLove';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DateInput } from '@/components/ui/DateInput';
import { FloatingHearts } from '@/components/ui/FloatingHearts';
import { ImageInput } from '@/components/ui/ImageInput';

export default function OnboardingScreen() {
  const { profile, updateProfile, loadSampleData } = useJournal();
  const { colors, fonts, radii } = useTheme();
  const { lang, setLang, t } = useI18n();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const titleFontSize = width < 380 ? 31 : 36;

  const [partnerAName, setPartnerAName] = useState(profile.partnerAName || '');
  const [partnerBName, setPartnerBName] = useState(profile.partnerBName || '');
  const [partnerAAvatar, setPartnerAAvatar] = useState<string | undefined>(profile.partnerAAvatar);
  const [partnerBAvatar, setPartnerBAvatar] = useState<string | undefined>(profile.partnerBAvatar);
  const [startDate, setStartDate] = useState(profile.startDate || getTodayISO());
  const [includeSample, setIncludeSample] = useState(true);
  const [error, setError] = useState('');

  const handleStart = () => {
    if (!partnerAName.trim() || !partnerBName.trim()) {
      setError(t.onboarding.validationNames);
      return;
    }
    updateProfile({
      partnerAName: partnerAName.trim(),
      partnerBName: partnerBName.trim(),
      partnerAAvatar,
      partnerBAvatar,
      startDate: startDate || getTodayISO(),
      onboarded: true,
    });
    if (includeSample) {
      loadSampleData();
    }
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <FloatingHearts />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.langRow}>
            <Pressable
              onPress={() => setLang('vi')}
              style={[
                styles.langPill,
                {
                  backgroundColor: lang === 'vi' ? colors.primary : colors.card,
                  borderColor: colors.border,
                  borderRadius: radii.full,
                },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: lang === 'vi' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                🇻🇳 VI
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLang('en')}
              style={[
                styles.langPill,
                {
                  backgroundColor: lang === 'en' ? colors.primary : colors.card,
                  borderColor: colors.border,
                  borderRadius: radii.full,
                },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: lang === 'en' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                🇺🇸 EN
              </Text>
            </Pressable>
          </View>

          <View style={styles.heroText}>
            <Text style={[styles.badge, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
              💕 {t.onboarding.badge}
            </Text>
            <Text
              style={[
                styles.title,
                {
                  color: colors.primaryDark,
                  fontFamily: fonts.display,
                  fontSize: titleFontSize,
                  lineHeight: titleFontSize + 8,
                },
              ]}
            >
              {t.onboarding.title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.onboarding.subtitle}
            </Text>
          </View>

          <Card style={styles.formCard} shadowLevel="lg">
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.onboarding.partnerALabel} *
              </Text>
              <TextInput
                value={partnerAName}
                onChangeText={(v) => {
                  setPartnerAName(v);
                  if (error) setError('');
                }}
                placeholder={t.onboarding.partnerAPlaceholder}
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

            <ImageInput
              label={`${t.onboarding.avatarOptional} — ${partnerAName || 'A'}`}
              value={partnerAAvatar}
              onChange={setPartnerAAvatar}
              shape="circle"
              allowUrl={false}
            />

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                {t.onboarding.partnerBLabel} *
              </Text>
              <TextInput
                value={partnerBName}
                onChangeText={(v) => {
                  setPartnerBName(v);
                  if (error) setError('');
                }}
                placeholder={t.onboarding.partnerBPlaceholder}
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

            <ImageInput
              label={`${t.onboarding.avatarOptional} — ${partnerBName || 'B'}`}
              value={partnerBAvatar}
              onChange={setPartnerBAvatar}
              shape="circle"
              allowUrl={false}
            />

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <DateInput
              label={t.onboarding.startDateLabel}
              value={startDate}
              onChange={setStartDate}
            />

            <View
              style={[
                styles.sampleRow,
                { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md },
              ]}
            >
              <Text style={[styles.sampleLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                ✨ {t.onboarding.loadSampleToggle}
              </Text>
              <Switch
                value={includeSample}
                onValueChange={setIncludeSample}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            {error ? (
              <Text style={[styles.error, { color: colors.danger, fontFamily: fonts.semibold }]}>
                {error}
              </Text>
            ) : null}

            <Button
              title={t.onboarding.startButton}
              onPress={handleStart}
              size="lg"
              fullWidth
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'flex-end',
    maxWidth: 520,
    width: '100%',
    justifyContent: 'flex-end',
  },
  langPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  langText: {
    fontSize: 12,
  },
  heroText: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 460,
    gap: 6,
  },
  badge: {
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    fontSize: 36,
    lineHeight: 44,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  formCard: {
    width: '100%',
    maxWidth: 520,
    padding: 22,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  divider: {
    height: 1,
    opacity: 0.7,
  },
  sampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 10,
  },
  sampleLabel: {
    flex: 1,
    fontSize: 13,
  },
  error: {
    fontSize: 13,
    textAlign: 'center',
  },
});
