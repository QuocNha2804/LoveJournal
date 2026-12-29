import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/store/AuthContext';
import { useJournal } from '@/store/JournalContext';
import { buildInviteLink, buildInviteShareText } from '@/lib/cloudSync';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ResponsiveContainer } from '@/components/ui/ResponsiveContainer';

export default function CoupleSyncScreen() {
  const params = useLocalSearchParams<{ invite?: string }>();
  const router = useRouter();
  const { colors, fonts, radii } = useTheme();
  const { lang, t } = useI18n();
  const {
    isConfigured,
    authLoading,
    user,
    coupleId,
    inviteCode,
    members,
    syncStatus,
    signIn,
    signUp,
    signOut,
    createSpace,
    joinSpace,
    regenerateCode,
    leaveSpace,
  } = useAuth();
  const { profile, settings, pushCurrentLocalToCloud, syncNow, updateProfile, resetAllData } = useJournal();

  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [codeInput, setCodeInput] = useState(
    typeof params.invite === 'string' ? params.invite.toUpperCase() : ''
  );

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const showNotice = (text: string, tone: 'success' | 'error' = 'success') => {
    setNotice({ text, tone });
    setTimeout(() => setNotice(null), 4000);
  };

  const resolveError = (code?: string) => {
    if (!code) return t.common.error;
    return (t.cloud.errors as Record<string, string>)[code] ?? code;
  };

  const handleAuthSubmit = async () => {
    if (!email.trim() || !password) {
      showNotice(t.cloud.errors.MISSING_FIELDS, 'error');
      return;
    }
    if (authTab === 'signup' && password.length < 8) {
      showNotice(t.cloud.errors.WEAK_PASSWORD, 'error');
      return;
    }
    setBusy(true);
    setNotice(null);
    const res =
      authTab === 'signin'
        ? await signIn(email, password)
        : await signUp(email, password);
    setBusy(false);

    if (!res.ok) {
      showNotice(resolveError(res.error), 'error');
      return;
    }
    if (res.needsEmailConfirm) {
      showNotice(t.cloud.confirmEmailNotice, 'success');
      setAuthTab('signin');
    } else {
      setPassword('');
    }
  };

  const handleCreateSpace = async () => {
    setBusy(true);
    setNotice(null);
    const res = await createSpace({
      partnerAName: profile.partnerAName || 'Bạn',
      partnerBName: profile.partnerBName || 'Người ấy',
      startDate: profile.startDate,
      coupleBio: profile.coupleBio,
      partnerAAvatar: profile.partnerAAvatar,
      partnerBAvatar: profile.partnerBAvatar,
      customCategories: settings.customCategories,
    });
    if (!res.ok || !res.coupleId) {
      setBusy(false);
      showNotice(resolveError(res.error), 'error');
      return;
    }
    updateProfile({ onboarded: true });
    await pushCurrentLocalToCloud(res.coupleId);
    setBusy(false);
    showNotice(t.cloud.syncedToast, 'success');
  };

  const handleJoinSpace = async () => {
    const clean = codeInput.trim().toUpperCase();
    if (clean.length < 6) {
      showNotice(t.cloud.errors.INVALID_INVITE_CODE, 'error');
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await joinSpace(clean);
    setBusy(false);
    if (!res.ok) {
      showNotice(resolveError(res.error), 'error');
      return;
    }
    setCodeInput('');
    updateProfile({ onboarded: true });
    showNotice(t.cloud.syncedToast, 'success');
  };

  const copyText = async (text: string, successMsg: string) => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showNotice(successMsg, 'success');
        return;
      } catch {
        // Fall through to Share
      }
    }
    try {
      await Share.share({ message: text });
    } catch {
      showNotice(successMsg, 'success');
    }
  };

  const handleShareInvite = async () => {
    if (!inviteCode) return;
    const shareText = buildInviteShareText(
      inviteCode,
      profile.partnerAName || user?.email || 'Love Journal',
      lang
    );
    const inviteLink = buildInviteLink(inviteCode);

    if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: t.appName,
            text: shareText,
            url: inviteLink,
          });
          return;
        } catch {
          // User cancelled or share unsupported; fall back to copy
        }
      }
      await copyText(inviteLink, t.cloud.linkCopied);
      return;
    }
    await Share.share({
      title: t.appName,
      message: shareText,
    });
  };

  const handleRegenCode = async () => {
    setBusy(true);
    const res = await regenerateCode();
    setBusy(false);
    if (res.ok) showNotice(t.cloud.regenDone, 'success');
    else showNotice(resolveError(res.error), 'error');
  };

  const handleSyncNow = async () => {
    setBusy(true);
    await syncNow();
    setBusy(false);
    showNotice(t.cloud.syncedToast, 'success');
  };

  const statusMeta =
    syncStatus === 'synced'
      ? { label: t.cloud.statusSynced, color: colors.success, bg: colors.successSoft, icon: 'cloud-done' as const }
      : syncStatus === 'syncing'
      ? { label: t.cloud.statusSyncing, color: colors.primaryDark, bg: colors.primarySoft, icon: 'cloud-upload-outline' as const }
      : syncStatus === 'error'
      ? { label: t.cloud.statusError, color: colors.danger, bg: colors.dangerSoft, icon: 'cloud-offline-outline' as const }
      : { label: t.cloud.statusOffline, color: colors.textSecondary, bg: colors.bgSecondary, icon: 'cloud-outline' as const };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ResponsiveContainer style={styles.container}>
            <View style={styles.headerRow}>
              <Pressable
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else router.replace(profile.onboarded ? '/(tabs)' : '/onboarding');
                }}
                style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </Pressable>
              <View style={styles.headerText}>
                <Text style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
                  {t.cloud.title}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  {t.cloud.subtitle}
                </Text>
              </View>
            </View>

            {notice ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor: notice.tone === 'error' ? colors.dangerSoft : colors.successSoft,
                    borderColor: notice.tone === 'error' ? colors.danger : colors.success,
                    borderRadius: radii.md,
                  },
                ]}
              >
                <Ionicons
                  name={notice.tone === 'error' ? 'alert-circle' : 'checkmark-circle'}
                  size={18}
                  color={notice.tone === 'error' ? colors.danger : colors.success}
                />
                <Text
                  style={[
                    styles.bannerText,
                    {
                      color: notice.tone === 'error' ? colors.danger : colors.success,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {notice.text}
                </Text>
              </View>
            ) : null}

            {!isConfigured ? (
              <Card style={styles.card}>
                <Text style={[styles.cardTitle, { color: colors.danger, fontFamily: fonts.bold }]}>
                  {t.cloud.errors.NOT_CONFIGURED}
                </Text>
              </Card>
            ) : authLoading ? (
              <Card style={styles.loadingCard}>
                <ActivityIndicator size="large" color={colors.primary} />
              </Card>
            ) : !user ? (
              <Card style={styles.card}>
                <View style={[styles.segment, { backgroundColor: colors.bgSecondary, borderRadius: radii.full }]}>
                  <Pressable
                    onPress={() => setAuthTab('signin')}
                    style={[
                      styles.segBtn,
                      authTab === 'signin' && { backgroundColor: colors.primary, borderRadius: radii.full },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: authTab === 'signin' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                      ]}
                    >
                      {t.cloud.signInTab}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setAuthTab('signup')}
                    style={[
                      styles.segBtn,
                      authTab === 'signup' && { backgroundColor: colors.primary, borderRadius: radii.full },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: authTab === 'signup' ? colors.white : colors.textSecondary, fontFamily: fonts.bold },
                      ]}
                    >
                      {t.cloud.signUpTab}
                    </Text>
                  </Pressable>
                </View>

                <Text style={[styles.hint, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  {t.cloud.accountHint}
                </Text>

                {codeInput ? (
                  <View style={[styles.pendingCodeBox, { backgroundColor: colors.primarySoft, borderRadius: radii.md }]}>
                    <Ionicons name="mail-open-outline" size={16} color={colors.primaryDark} />
                    <Text style={[styles.pendingCodeText, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                      {t.cloud.inviteCodeLabel}: {codeInput}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                    {t.cloud.emailLabel}
                  </Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder={t.cloud.emailPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoCorrect={false}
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

                <View style={styles.field}>
                  <Text style={[styles.label, { color: colors.text, fontFamily: fonts.semibold }]}>
                    {t.cloud.passwordLabel}
                  </Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t.cloud.passwordPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    autoCapitalize="none"
                    onSubmitEditing={() => void handleAuthSubmit()}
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

                <Button
                  title={authTab === 'signin' ? t.cloud.signInBtn : t.cloud.signUpBtn}
                  icon={authTab === 'signin' ? 'log-in-outline' : 'person-add-outline'}
                  loading={busy}
                  onPress={() => void handleAuthSubmit()}
                  fullWidth
                />
              </Card>
            ) : !coupleId ? (
              <>
                <Card soft style={styles.accountRowCard}>
                  <View style={styles.accountInfo}>
                    <Ionicons name="person-circle" size={28} color={colors.primary} />
                    <View style={styles.flex}>
                      <Text style={[styles.accountEyebrow, { color: colors.textMuted, fontFamily: fonts.semibold }]}>
                        {t.cloud.signedInAs}
                      </Text>
                      <Text style={[styles.accountEmail, { color: colors.text, fontFamily: fonts.bold }]}>
                        {user.email}
                      </Text>
                    </View>
                  </View>
                  <Button
                    title={t.cloud.signOut}
                    size="sm"
                    variant="ghost"
                    icon="log-out-outline"
                    onPress={() => setConfirmSignOut(true)}
                  />
                </Card>

                <Card style={styles.card}>
                  <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                    💞 {t.cloud.joinSpaceTitle}
                  </Text>
                  <Text style={[styles.hint, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    {t.cloud.joinSpaceDesc}
                  </Text>
                  <TextInput
                    value={codeInput}
                    onChangeText={(v) => setCodeInput(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                    placeholder={t.cloud.inviteCodePlaceholder}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={8}
                    style={[
                      styles.codeInput,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: colors.primary,
                        borderRadius: radii.md,
                        color: colors.primaryDark,
                        fontFamily: fonts.bold,
                      },
                    ]}
                  />
                  <Button
                    title={t.cloud.joinSpaceBtn}
                    icon="heart"
                    loading={busy}
                    onPress={() => void handleJoinSpace()}
                    fullWidth
                  />
                </Card>

                <Card style={styles.card}>
                  <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                    ☁️ {t.cloud.createSpaceTitle}
                  </Text>
                  <Text style={[styles.hint, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    {t.cloud.createSpaceDesc}
                  </Text>
                  <Button
                    title={t.cloud.createSpaceBtn}
                    variant="secondary"
                    icon="sparkles-outline"
                    loading={busy}
                    onPress={() => void handleCreateSpace()}
                    fullWidth
                  />
                </Card>
              </>
            ) : (
              <>
                <Card style={styles.card}>
                  <View style={styles.statusRow}>
                    <View style={[styles.statusPill, { backgroundColor: statusMeta.bg, borderRadius: radii.full }]}>
                      <Ionicons name={statusMeta.icon} size={16} color={statusMeta.color} />
                      <Text style={[styles.statusText, { color: statusMeta.color, fontFamily: fonts.bold }]}>
                        {statusMeta.label}
                      </Text>
                    </View>
                    <Button
                      title={t.cloud.syncNow}
                      size="sm"
                      variant="secondary"
                      icon="sync-outline"
                      loading={busy}
                      onPress={() => void handleSyncNow()}
                    />
                  </View>

                  {members.length >= 2 ? (
                    <View
                      style={[
                        styles.lockedBox,
                        { backgroundColor: colors.successSoft, borderColor: colors.success, borderRadius: radii.lg },
                      ]}
                    >
                      <Ionicons name="shield-checkmark" size={28} color={colors.success} />
                      <Text style={[styles.lockedTitle, { color: colors.success, fontFamily: fonts.bold }]}>
                        {t.cloud.lockedTitle}
                      </Text>
                      <Text style={[styles.lockedDesc, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                        {t.cloud.lockedDesc}
                      </Text>
                    </View>
                  ) : (
                    <>
                      <View
                        style={[
                          styles.codeBox,
                          { backgroundColor: colors.primarySoft, borderColor: colors.primary, borderRadius: radii.lg },
                        ]}
                      >
                        <Text style={[styles.codeEyebrow, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                          {t.cloud.inviteCodeLabel.toUpperCase()}
                        </Text>
                        <Text style={[styles.bigCode, { color: colors.primaryDark, fontFamily: fonts.bold }]}>
                          {inviteCode || '--------'}
                        </Text>
                      </View>

                      <View style={styles.actionRow}>
                        <Button
                          title={t.cloud.copyCode}
                          size="sm"
                          variant="secondary"
                          icon="copy-outline"
                          onPress={() => inviteCode && void copyText(inviteCode, t.cloud.codeCopied)}
                          style={styles.flex}
                        />
                        <Button
                          title={t.cloud.shareLink}
                          size="sm"
                          icon="share-social-outline"
                          onPress={() => void handleShareInvite()}
                          style={styles.flex}
                        />
                      </View>

                      <Button
                        title={t.cloud.regenCode}
                        size="sm"
                        variant="ghost"
                        icon="refresh-outline"
                        disabled={busy}
                        onPress={() => void handleRegenCode()}
                        fullWidth
                      />
                    </>
                  )}
                </Card>

                <Card style={styles.card}>
                  <View style={styles.statusRow}>
                    <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                      👥 {t.cloud.membersTitle}
                    </Text>
                    <Chip
                      label={members.length >= 2 ? t.cloud.pairedComplete : t.cloud.waitingPartner}
                      tone={members.length >= 2 ? 'success' : 'peach'}
                    />
                  </View>

                  <View style={styles.memberList}>
                    {members.map((m) => (
                      <View
                        key={m.userId}
                        style={[
                          styles.memberRow,
                          { backgroundColor: colors.cardSoft, borderColor: colors.border, borderRadius: radii.md },
                        ]}
                      >
                        <Ionicons
                          name={m.role === 'owner' ? 'heart-circle' : 'person-circle'}
                          size={24}
                          color={m.role === 'owner' ? colors.primary : colors.peach}
                        />
                        <View style={styles.flex}>
                          <Text style={[styles.memberEmail, { color: colors.text, fontFamily: fonts.bold }]}>
                            {m.email || (m.userId === user.id ? user.email : 'Partner')}
                          </Text>
                          <Text style={[styles.memberRole, { color: colors.textMuted, fontFamily: fonts.medium }]}>
                            {m.role === 'owner' ? t.cloud.ownerRole : t.cloud.partnerRole}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </Card>

                <View style={styles.footerActions}>
                  <Button
                    title={t.cloud.leaveSpace}
                    variant="outline"
                    icon="unlink-outline"
                    onPress={() => setConfirmLeave(true)}
                    fullWidth
                  />
                  <Button
                    title={t.cloud.signOut}
                    variant="ghost"
                    icon="log-out-outline"
                    onPress={() => setConfirmSignOut(true)}
                    fullWidth
                  />
                </View>
              </>
            )}
          </ResponsiveContainer>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={confirmLeave}
        title={t.cloud.leaveTitle}
        message={t.cloud.leaveMsg}
        confirmText={t.common.confirm}
        cancelText={t.common.cancel}
        destructive
        icon="unlink-outline"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          void leaveSpace();
        }}
      />

      <ConfirmModal
        visible={confirmSignOut}
        title={t.cloud.signOutTitle}
        message={t.cloud.signOutMsg}
        confirmText={t.cloud.signOut}
        cancelText={t.common.cancel}
        destructive
        icon="log-out-outline"
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={() => {
          setConfirmSignOut(false);
          void (async () => {
            await signOut();
            await resetAllData();
          })();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingVertical: 14, paddingBottom: 36 },
  container: { gap: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, gap: 2 },
  title: { fontSize: 28, lineHeight: 34 },
  subtitle: { fontSize: 12, lineHeight: 17 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  bannerText: { flex: 1, fontSize: 13 },
  loadingCard: { alignItems: 'center', paddingVertical: 40 },
  card: { padding: 18, gap: 14 },
  cardTitle: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 19 },
  segment: { flexDirection: 'row', padding: 4, gap: 4 },
  segBtn: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  segText: { fontSize: 13 },
  field: { gap: 6 },
  label: { fontSize: 13 },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  codeInput: {
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 24,
    letterSpacing: 6,
    textAlign: 'center',
  },
  pendingCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  pendingCodeText: { fontSize: 13 },
  accountRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 14,
  },
  accountInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  accountEyebrow: { fontSize: 11 },
  accountEmail: { fontSize: 13 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  statusText: { fontSize: 12 },
  codeBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 4,
  },
  codeEyebrow: { fontSize: 11, letterSpacing: 1 },
  bigCode: { fontSize: 28, letterSpacing: 5 },
  lockedBox: {
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: { fontSize: 15, textAlign: 'center' },
  lockedDesc: { fontSize: 12, lineHeight: 18, textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: 10 },
  memberList: { gap: 8 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  memberEmail: { fontSize: 13 },
  memberRole: { fontSize: 11 },
  footerActions: { gap: 8 },
});
