import React, { useState } from 'react';
import {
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/store/AuthContext';
import { useJournal } from '@/store/JournalContext';
import {
  exportJournalCsv,
  exportJournalJson,
  parseAndValidateImport,
} from '@/store/storage';
import { CoupleProfile } from '@/types/journal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DateInput } from '@/components/ui/DateInput';
import { ImageInput } from '@/components/ui/ImageInput';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';

function ProfileEditorCard({
  profile,
  onSave,
  onError,
}: {
  profile: CoupleProfile;
  onSave: (patch: Partial<CoupleProfile>) => void;
  onError: (msg: string) => void;
}) {
  const { colors, fonts, radii } = useTheme();
  const { t } = useI18n();

  const [partnerAName, setPartnerAName] = useState(profile.partnerAName);
  const [partnerBName, setPartnerBName] = useState(profile.partnerBName);
  const [partnerAAvatar, setPartnerAAvatar] = useState<string | undefined>(profile.partnerAAvatar);
  const [partnerBAvatar, setPartnerBAvatar] = useState<string | undefined>(profile.partnerBAvatar);
  const [startDate, setStartDate] = useState(profile.startDate);
  const [coupleBio, setCoupleBio] = useState(profile.coupleBio ?? '');

  const handleSaveProfile = () => {
    if (!partnerAName.trim() || !partnerBName.trim()) {
      onError(t.onboarding.validationNames);
      return;
    }
    onSave({
      partnerAName: partnerAName.trim(),
      partnerBName: partnerBName.trim(),
      partnerAAvatar,
      partnerBAvatar,
      startDate,
      coupleBio: coupleBio.trim() || undefined,
      onboarded: true,
    });
  };

  return (
    <Card style={styles.card}>
      <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
        💑 {t.settings.profileSection}
      </Text>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
          {t.onboarding.partnerALabel}
        </Text>
        <TextInput
          value={partnerAName}
          onChangeText={setPartnerAName}
          placeholder={t.onboarding.partnerAPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.border, borderRadius: radii.md, color: colors.text, fontFamily: fonts.medium },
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

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
          {t.onboarding.partnerBLabel}
        </Text>
        <TextInput
          value={partnerBName}
          onChangeText={setPartnerBName}
          placeholder={t.onboarding.partnerBPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.border, borderRadius: radii.md, color: colors.text, fontFamily: fonts.medium },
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

      <DateInput label={t.onboarding.startDateLabel} value={startDate} onChange={setStartDate} />

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
          {t.settings.bioLabel}
        </Text>
        <TextInput
          value={coupleBio}
          onChangeText={setCoupleBio}
          placeholder={t.settings.bioPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            { backgroundColor: colors.inputBg, borderColor: colors.border, borderRadius: radii.md, color: colors.text, fontFamily: fonts.medium },
          ]}
        />
      </View>

      <Button title={t.settings.saveProfile} icon="heart" onPress={handleSaveProfile} fullWidth />
    </Card>
  );
}

export default function SettingsScreen() {
  const {
    profile,
    foods,
    places,
    notes,
    updateProfile,
    getExportPayload,
    importAllData,
    loadSampleData,
    resetAllData,
  } = useJournal();
  const { colors, fonts, isDark, radii, toggleTheme } = useTheme();
  const { lang, setLang, t } = useI18n();
  const { coupleId, inviteCode, members, syncStatus } = useAuth();
  const router = useRouter();

  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [confirmSample, setConfirmSample] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const showNotice = (text: string, isError = false) => {
    setFeedback({ text, isError });
    setTimeout(() => setFeedback(null), 3200);
  };

  const profileKey = `${profile.partnerAName}|${profile.partnerBName}|${profile.startDate}|${profile.coupleBio ?? ''}|${profile.partnerAAvatar ?? ''}|${profile.partnerBAvatar ?? ''}`;

  const handleExportJson = async () => {
    const ok = await exportJournalJson(getExportPayload());
    if (ok) showNotice(t.settings.exportSuccess);
  };

  const handleExportCsv = async () => {
    const ok = await exportJournalCsv(foods, places);
    if (ok) showNotice(t.settings.exportSuccess);
  };

  const handleImportSubmit = (raw: string) => {
    const res = parseAndValidateImport(raw);
    if (!res.ok) {
      showNotice(t.settings.importError, true);
      return;
    }
    importAllData(res.data);
    setImportModalOpen(false);
    setImportText('');
    showNotice(t.settings.importSuccess);
  };

  const handlePickWebFile = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImportText(reader.result);
          handleImportSubmit(reader.result);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer style={styles.container}>
          <View>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
              {t.settings.title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.settings.subtitle}
            </Text>
          </View>

          {feedback ? (
            <View
              style={[
                styles.toast,
                {
                  backgroundColor: feedback.isError ? colors.dangerSoft : colors.successSoft,
                  borderColor: feedback.isError ? colors.danger : colors.success,
                  borderRadius: radii.md,
                },
              ]}
            >
              <Ionicons
                name={feedback.isError ? 'alert-circle' : 'checkmark-circle'}
                size={18}
                color={feedback.isError ? colors.danger : colors.success}
              />
              <Text
                style={[
                  styles.toastText,
                  { color: feedback.isError ? colors.danger : colors.success, fontFamily: fonts.bold },
                ]}
              >
                {feedback.text}
              </Text>
            </View>
          ) : null}

          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                ☁️ {t.cloud.cardTitle}
              </Text>
              <Text
                style={[
                  styles.cloudBadgeText,
                  {
                    color:
                      syncStatus === 'synced'
                        ? colors.success
                        : syncStatus === 'syncing'
                        ? colors.primaryDark
                        : syncStatus === 'error'
                        ? colors.danger
                        : colors.textMuted,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {syncStatus === 'synced'
                  ? t.cloud.statusSynced
                  : syncStatus === 'syncing'
                  ? t.cloud.statusSyncing
                  : syncStatus === 'error'
                  ? t.cloud.statusError
                  : t.cloud.statusOffline}
              </Text>
            </View>
            <Text style={[styles.rowSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {coupleId && inviteCode
                ? `${members.length >= 2 ? t.cloud.pairedComplete : t.cloud.waitingPartner} · ${t.cloud.inviteCodeLabel}: ${inviteCode}`
                : t.cloud.subtitle}
            </Text>
            <Button
              title={t.cloud.openButton}
              icon="cloud-outline"
              variant={coupleId ? 'secondary' : 'primary'}
              onPress={() => router.push('/couple-sync')}
              fullWidth
            />
          </Card>

          <ProfileEditorCard
            key={profileKey}
            profile={profile}
            onSave={(patch) => {
              updateProfile(patch);
              showNotice(t.settings.profileSaved);
            }}
            onError={(msg) => showNotice(msg, true)}
          />

          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              🎨 {t.settings.appearanceSection}
            </Text>

            <View style={styles.rowBetween}>
              <View style={styles.flex1}>
                <Text style={[styles.rowTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                  {t.settings.darkMode}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                  {isDark ? t.settings.darkModeDesc : t.settings.lightModeDesc}
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.rowBetween}>
              <Text style={[styles.rowTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                {t.settings.language}
              </Text>
              <View style={styles.langBtns}>
                <Pressable
                  onPress={() => setLang('vi')}
                  style={[
                    styles.langBtn,
                    {
                      backgroundColor: lang === 'vi' ? colors.primary : colors.bgSecondary,
                      borderColor: colors.border,
                      borderRadius: radii.full,
                    },
                  ]}
                >
                  <Text style={[styles.langBtnText, { color: lang === 'vi' ? colors.white : colors.textSecondary, fontFamily: fonts.bold }]}>
                    🇻🇳 VI
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setLang('en')}
                  style={[
                    styles.langBtn,
                    {
                      backgroundColor: lang === 'en' ? colors.primary : colors.bgSecondary,
                      borderColor: colors.border,
                      borderRadius: radii.full,
                    },
                  ]}
                >
                  <Text style={[styles.langBtnText, { color: lang === 'en' ? colors.white : colors.textSecondary, fontFamily: fonts.bold }]}>
                    🇺🇸 EN
                  </Text>
                </Pressable>
              </View>
            </View>
          </Card>

          <Card style={styles.card}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              💾 {t.settings.backupSection}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.settings.backupDesc}
            </Text>
            <Text style={[styles.statsNote, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
              {t.settings.statsSummary
                .replace('{foods}', String(foods.length))
                .replace('{places}', String(places.length))
                .replace('{notes}', String(notes.length))}
            </Text>

            <View style={styles.backupBtns}>
              <Button title={t.settings.exportJson} variant="secondary" icon="download-outline" onPress={handleExportJson} fullWidth />
              <Button title={t.settings.exportCsv} variant="secondary" icon="document-text-outline" onPress={handleExportCsv} fullWidth />
              <Button
                title={t.settings.importJson}
                variant="outline"
                icon="cloud-upload-outline"
                onPress={() => setImportModalOpen(true)}
                fullWidth
              />
              <Button
                title={t.common.loadSample}
                variant="ghost"
                icon="sparkles-outline"
                onPress={() => setConfirmSample(true)}
                fullWidth
              />
              <Button
                title={t.settings.resetButton}
                variant="danger"
                icon="trash-outline"
                onPress={() => setConfirmReset(true)}
                fullWidth
              />
            </View>
          </Card>
        </ResponsiveContainer>
      </ScrollView>

      <Modal visible={importModalOpen} transparent animationType="fade" onRequestClose={() => setImportModalOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setImportModalOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.dialog, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.lg }]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              {t.settings.importModalTitle}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {t.settings.importModalHint}
            </Text>
            {Platform.OS === 'web' ? (
              <Button title={t.settings.chooseFile} variant="secondary" icon="folder-open-outline" onPress={handlePickWebFile} fullWidth />
            ) : null}
            <TextInput
              value={importText}
              onChangeText={setImportText}
              placeholder='{"version":1,"profile":...}'
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.importArea,
                { backgroundColor: colors.inputBg, borderColor: colors.border, borderRadius: radii.md, color: colors.text, fontFamily: fonts.medium },
              ]}
            />
            <View style={styles.dialogActions}>
              <Button title={t.common.cancel} variant="secondary" onPress={() => setImportModalOpen(false)} style={styles.flex1} />
              <Button title={t.common.confirm} onPress={() => handleImportSubmit(importText)} style={styles.flex1} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmModal
        visible={confirmSample}
        title={t.settings.loadSampleTitle}
        message={t.settings.loadSampleMsg}
        confirmText={t.common.confirm}
        cancelText={t.common.cancel}
        icon="sparkles-outline"
        onCancel={() => setConfirmSample(false)}
        onConfirm={() => {
          setConfirmSample(false);
          loadSampleData();
          showNotice(t.settings.importSuccess);
        }}
      />

      <ConfirmModal
        visible={confirmReset}
        title={t.settings.resetTitle}
        message={t.settings.resetMsg}
        confirmText={t.common.delete}
        cancelText={t.common.cancel}
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await resetAllData();
          showNotice(t.settings.resetDone);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingVertical: 14, paddingBottom: 32 },
  container: { gap: 14 },
  title: { fontSize: 32, lineHeight: 38 },
  subtitle: { fontSize: 13 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  toastText: { fontSize: 13, flex: 1 },
  card: { gap: 14 },
  sectionTitle: { fontSize: 17 },
  field: { gap: 6 },
  label: { fontSize: 13 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  flex1: { flex: 1 },
  rowTitle: { fontSize: 14 },
  rowSub: { fontSize: 12, lineHeight: 18 },
  cloudBadgeText: { fontSize: 11 },
  divider: { height: 1 },
  langBtns: { flexDirection: 'row', gap: 6 },
  langBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  langBtnText: { fontSize: 12 },
  statsNote: { fontSize: 12 },
  backupBtns: { gap: 8 },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  dialog: {
    width: '100%',
    maxWidth: 460,
    padding: 20,
    borderWidth: 1,
    gap: 12,
  },
  importArea: {
    minHeight: 140,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
  },
});
