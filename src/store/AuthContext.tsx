import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, registerSupabaseAutoRefresh, supabase } from '@/lib/supabase';
import { clearSignedUrlCache } from '@/lib/cloudMedia';
import { CoupleMemberInfo, fetchMyCoupleSpace } from '@/lib/cloudSync';

export type SyncStatus = 'offline' | 'syncing' | 'synced' | 'error';

export interface AuthActionResult {
  ok: boolean;
  needsEmailConfirm?: boolean;
  error?: string;
}

export interface CreateSpaceParams {
  partnerAName: string;
  partnerBName: string;
  startDate: string;
  coupleBio?: string;
  partnerAAvatar?: string;
  partnerBAvatar?: string;
  customCategories?: string[];
}

interface AuthContextValue {
  isConfigured: boolean;
  authLoading: boolean;
  session: Session | null;
  user: User | null;
  coupleId: string | null;
  inviteCode: string | null;
  members: CoupleMemberInfo[];
  syncStatus: SyncStatus;
  setSyncStatus: (status: SyncStatus) => void;
  setCoupleMeta: (meta: { inviteCode?: string; members?: CoupleMemberInfo[] }) => void;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  createSpace: (params: CreateSpaceParams) => Promise<{ ok: boolean; coupleId?: string; inviteCode?: string; error?: string }>;
  joinSpace: (code: string) => Promise<{ ok: boolean; coupleId?: string; inviteCode?: string; error?: string }>;
  regenerateCode: () => Promise<{ ok: boolean; inviteCode?: string; error?: string }>;
  leaveSpace: () => Promise<{ ok: boolean; error?: string }>;
  refreshSpace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'INVALID_CREDENTIALS';
  if (lower.includes('user already registered')) return 'EMAIL_ALREADY_EXISTS';
  if (lower.includes('password should be at least')) return 'WEAK_PASSWORD';
  if (lower.includes('email not confirmed')) return 'EMAIL_NOT_CONFIRMED';
  if (lower.includes('invalid_invite_code')) return 'INVALID_INVITE_CODE';
  if (lower.includes('rate_limited')) return 'RATE_LIMITED';
  if (lower.includes('couple_full')) return 'COUPLE_FULL';
  if (lower.includes('already_in_couple')) return 'ALREADY_IN_COUPLE';
  return raw;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [members, setMembers] = useState<CoupleMemberInfo[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('offline');

  const user = session?.user ?? null;

  const loadSpaceForUser = useCallback(async (userId?: string | null) => {
    if (!isSupabaseConfigured || !userId) {
      setCoupleId(null);
      setInviteCode(null);
      setMembers([]);
      setSyncStatus('offline');
      return;
    }
    try {
      const space = await fetchMyCoupleSpace(userId);
      if (space) {
        setCoupleId(space.coupleId);
        setInviteCode(space.inviteCode);
        setMembers(space.members);
      } else {
        setCoupleId(null);
        setInviteCode(null);
        setMembers([]);
        setSyncStatus('offline');
      }
    } catch {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    registerSupabaseAutoRefresh();

    let mounted = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session ?? null);
        await loadSpaceForUser(data.session?.user?.id);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      void loadSpaceForUser(nextSession?.user?.id);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadSpaceForUser]);

  const setCoupleMeta = useCallback(
    (meta: { inviteCode?: string; members?: CoupleMemberInfo[] }) => {
      if (meta.inviteCode !== undefined) setInviteCode(meta.inviteCode);
      if (meta.members !== undefined) setMembers(meta.members);
    },
    []
  );

  const refreshSpace = useCallback(async () => {
    await loadSpaceForUser(user?.id);
  }, [loadSpaceForUser, user?.id]);

  const signUp = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) return { ok: false, error: 'NOT_CONFIGURED' };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      return { ok: false, error: mapAuthError(error.message) };
    }
    if (!data.session) {
      return { ok: true, needsEmailConfirm: true };
    }
    return { ok: true };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) return { ok: false, error: 'NOT_CONFIGURED' };
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { ok: false, error: mapAuthError(error.message) };
    }
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    clearSignedUrlCache();
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setCoupleId(null);
    setInviteCode(null);
    setMembers([]);
    setSyncStatus('offline');
  }, []);

  const createSpace = useCallback(
    async (params: CreateSpaceParams) => {
      if (!isSupabaseConfigured || !user) return { ok: false, error: 'UNAUTHENTICATED' };
      setSyncStatus('syncing');
      const { data, error } = await supabase.rpc('create_couple_space', {
        p_partner_a_name: params.partnerAName,
        p_partner_b_name: params.partnerBName,
        p_start_date: params.startDate,
        p_couple_bio: params.coupleBio ?? null,
        p_partner_a_avatar:
          params.partnerAAvatar && params.partnerAAvatar.startsWith('http')
            ? params.partnerAAvatar
            : null,
        p_partner_b_avatar:
          params.partnerBAvatar && params.partnerBAvatar.startsWith('http')
            ? params.partnerBAvatar
            : null,
        p_custom_categories: params.customCategories ?? [],
      });

      if (error || !data) {
        setSyncStatus('error');
        return { ok: false, error: mapAuthError(error?.message || 'ERROR') };
      }

      const payload = data as { id: string; invite_code: string };
      setCoupleId(payload.id);
      setInviteCode(payload.invite_code);
      const space = await fetchMyCoupleSpace(user.id);
      if (space) setMembers(space.members);
      return { ok: true, coupleId: payload.id, inviteCode: payload.invite_code };
    },
    [user]
  );

  const joinSpace = useCallback(
    async (code: string) => {
      if (!isSupabaseConfigured || !user) return { ok: false, error: 'UNAUTHENTICATED' };
      setSyncStatus('syncing');
      const { data, error } = await supabase.rpc('join_couple_by_code', {
        p_code: code.trim().toUpperCase(),
      });

      if (error || !data) {
        setSyncStatus('offline');
        return { ok: false, error: mapAuthError(error?.message || 'INVALID_INVITE_CODE') };
      }

      const payload = data as { id: string; invite_code: string };
      setCoupleId(payload.id);
      setInviteCode(payload.invite_code);
      const space = await fetchMyCoupleSpace(user.id);
      if (space) setMembers(space.members);
      return { ok: true, coupleId: payload.id, inviteCode: payload.invite_code };
    },
    [user]
  );

  const regenerateCode = useCallback(async () => {
    if (!isSupabaseConfigured || !coupleId) return { ok: false, error: 'NO_SPACE' };
    const { data, error } = await supabase.rpc('regenerate_invite_code', {
      p_couple_id: coupleId,
    });
    if (error || !data) {
      return { ok: false, error: mapAuthError(error?.message || 'ERROR') };
    }
    const nextCode = String(data);
    setInviteCode(nextCode);
    return { ok: true, inviteCode: nextCode };
  }, [coupleId]);

  const leaveSpace = useCallback(async () => {
    if (!isSupabaseConfigured || !coupleId || !user) return { ok: false, error: 'NO_SPACE' };
    const { error } = await supabase
      .from('couple_members')
      .delete()
      .eq('couple_id', coupleId)
      .eq('user_id', user.id);

    if (error) {
      return { ok: false, error: mapAuthError(error.message) };
    }
    setCoupleId(null);
    setInviteCode(null);
    setMembers([]);
    setSyncStatus('offline');
    return { ok: true };
  }, [coupleId, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      authLoading,
      session,
      user,
      coupleId,
      inviteCode,
      members,
      syncStatus,
      setSyncStatus,
      setCoupleMeta,
      signUp,
      signIn,
      signOut,
      createSpace,
      joinSpace,
      regenerateCode,
      leaveSpace,
      refreshSpace,
    }),
    [
      authLoading,
      session,
      user,
      coupleId,
      inviteCode,
      members,
      syncStatus,
      setCoupleMeta,
      signUp,
      signIn,
      signOut,
      createSpace,
      joinSpace,
      regenerateCode,
      leaveSpace,
      refreshSpace,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
