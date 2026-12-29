import { Platform } from 'react-native';
import { CoupleProfile, DiaryNote, FoodItem, PlaceItem } from '@/types/journal';
import {
  extractStoragePath,
  resolveCoupleImageUrl,
  resolveCoupleImageUrlsBatch,
  toCanonicalStorageUri,
  uploadCoupleImage,
} from './cloudMedia';
import { isSupabaseConfigured, supabase } from './supabase';

export interface CoupleMemberInfo {
  userId: string;
  role: 'owner' | 'partner';
  email: string | null;
  joinedAt: string;
}

export interface CoupleRow {
  id: string;
  invite_code: string;
  partner_a_name: string;
  partner_a_avatar: string | null;
  partner_b_name: string;
  partner_b_avatar: string | null;
  start_date: string;
  couple_bio: string | null;
  custom_categories: string[] | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CoupleMemberRow {
  couple_id: string;
  user_id: string;
  role: 'owner' | 'partner';
  display_email: string | null;
  joined_at: string;
}

export interface FoodRow {
  id: string;
  couple_id: string;
  name: string;
  image: string | null;
  notes: string | null;
  rating: number;
  date: string | null;
  tags: string[] | null;
  place_id: string | null;
  is_favorite: boolean;
  is_wishlist: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlaceRow {
  id: string;
  couple_id: string;
  name: string;
  category: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  image: string | null;
  notes: string | null;
  rating: number;
  visit_date: string | null;
  tags: string[] | null;
  is_favorite: boolean;
  is_wishlist: boolean;
  created_at: string;
  updated_at: string;
}

export interface NoteRow {
  id: string;
  couple_id: string;
  date: string;
  title: string;
  content: string;
  mood: string;
  image: string | null;
  created_at: string;
  updated_at: string;
}

function applyResolved(raw: string | null | undefined, map: Map<string, string>): string | undefined {
  if (!raw) return undefined;
  const path = extractStoragePath(raw);
  if (!path) return raw;
  return map.get(path);
}

export function mapCoupleRowToProfile(row: CoupleRow): CoupleProfile {
  return {
    partnerAName: row.partner_a_name ?? '',
    partnerAAvatar: row.partner_a_avatar ?? undefined,
    partnerBName: row.partner_b_name ?? '',
    partnerBAvatar: row.partner_b_avatar ?? undefined,
    startDate: row.start_date,
    coupleBio: row.couple_bio ?? undefined,
    onboarded: true,
  };
}

export async function resolveProfileImages(profile: CoupleProfile): Promise<CoupleProfile> {
  const [partnerAAvatar, partnerBAvatar] = await Promise.all([
    resolveCoupleImageUrl(profile.partnerAAvatar),
    resolveCoupleImageUrl(profile.partnerBAvatar),
  ]);
  return { ...profile, partnerAAvatar, partnerBAvatar };
}

export function mapMemberRow(row: CoupleMemberRow): CoupleMemberInfo {
  return {
    userId: row.user_id,
    role: row.role,
    email: row.display_email,
    joinedAt: row.joined_at,
  };
}

export function mapFoodRow(row: FoodRow): FoodItem {
  return {
    id: row.id,
    name: row.name,
    image: row.image ?? undefined,
    notes: row.notes ?? undefined,
    rating: row.rating,
    date: row.date ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    placeId: row.place_id ?? undefined,
    isFavorite: Boolean(row.is_favorite),
    isWishlist: Boolean(row.is_wishlist),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function resolveFoodImage(item: FoodItem): Promise<FoodItem> {
  if (!item.image) return item;
  const image = await resolveCoupleImageUrl(item.image);
  return { ...item, image };
}

export function mapPlaceRow(row: PlaceRow): PlaceItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category || 'food',
    address: row.address ?? undefined,
    lat: typeof row.lat === 'number' ? row.lat : undefined,
    lng: typeof row.lng === 'number' ? row.lng : undefined,
    image: row.image ?? undefined,
    notes: row.notes ?? undefined,
    rating: row.rating,
    visitDate: row.visit_date ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    isFavorite: Boolean(row.is_favorite),
    isWishlist: Boolean(row.is_wishlist),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function resolvePlaceImage(item: PlaceItem): Promise<PlaceItem> {
  if (!item.image) return item;
  const image = await resolveCoupleImageUrl(item.image);
  return { ...item, image };
}

export function mapNoteRow(row: NoteRow): DiaryNote {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    content: row.content ?? '',
    mood: row.mood || '🥰',
    image: row.image ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function resolveNoteImage(item: DiaryNote): Promise<DiaryNote> {
  if (!item.image) return item;
  const image = await resolveCoupleImageUrl(item.image);
  return { ...item, image };
}

function foodToRow(coupleId: string, item: FoodItem, imageUri?: string): FoodRow {
  return {
    id: item.id,
    couple_id: coupleId,
    name: item.name,
    image: toCanonicalStorageUri(imageUri ?? item.image) ?? null,
    notes: item.notes ?? null,
    rating: Math.min(5, Math.max(1, Math.round(item.rating || 5))),
    date: item.date ?? null,
    tags: item.tags ?? [],
    place_id: item.placeId ?? null,
    is_favorite: Boolean(item.isFavorite),
    is_wishlist: Boolean(item.isWishlist),
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

function placeToRow(coupleId: string, item: PlaceItem, imageUri?: string): PlaceRow {
  return {
    id: item.id,
    couple_id: coupleId,
    name: item.name,
    category: item.category || 'food',
    address: item.address ?? null,
    lat: typeof item.lat === 'number' ? item.lat : null,
    lng: typeof item.lng === 'number' ? item.lng : null,
    image: toCanonicalStorageUri(imageUri ?? item.image) ?? null,
    notes: item.notes ?? null,
    rating: Math.min(5, Math.max(1, Math.round(item.rating || 5))),
    visit_date: item.visitDate ?? null,
    tags: item.tags ?? [],
    is_favorite: Boolean(item.isFavorite),
    is_wishlist: Boolean(item.isWishlist),
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

function noteToRow(coupleId: string, item: DiaryNote, imageUri?: string): NoteRow {
  return {
    id: item.id,
    couple_id: coupleId,
    date: item.date,
    title: item.title,
    content: item.content ?? '',
    mood: item.mood || '🥰',
    image: toCanonicalStorageUri(imageUri ?? item.image) ?? null,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

export async function fetchMyCoupleSpace(userId: string): Promise<{
  coupleId: string;
  inviteCode: string;
  members: CoupleMemberInfo[];
} | null> {
  if (!isSupabaseConfigured || !userId) return null;

  const { data: membership, error: memErr } = await supabase
    .from('couple_members')
    .select('couple_id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (memErr || !membership?.couple_id) return null;

  const coupleId = membership.couple_id as string;
  const [{ data: couple }, { data: members }] = await Promise.all([
    supabase.from('couples').select('id, invite_code').eq('id', coupleId).maybeSingle(),
    supabase
      .from('couple_members')
      .select('couple_id, user_id, role, display_email, joined_at')
      .eq('couple_id', coupleId)
      .order('joined_at', { ascending: true }),
  ]);

  if (!couple?.id) return null;

  return {
    coupleId: couple.id as string,
    inviteCode: couple.invite_code as string,
    members: ((members ?? []) as CoupleMemberRow[]).map(mapMemberRow),
  };
}

export async function fetchCoupleBundle(coupleId: string): Promise<{
  profile: CoupleProfile;
  inviteCode: string;
  customCategories: string[];
  members: CoupleMemberInfo[];
  foods: FoodItem[];
  places: PlaceItem[];
  notes: DiaryNote[];
} | null> {
  if (!isSupabaseConfigured || !coupleId) return null;

  const [coupleRes, membersRes, foodsRes, placesRes, notesRes] = await Promise.all([
    supabase.from('couples').select('*').eq('id', coupleId).maybeSingle(),
    supabase
      .from('couple_members')
      .select('couple_id, user_id, role, display_email, joined_at')
      .eq('couple_id', coupleId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('foods')
      .select('*')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false }),
    supabase
      .from('places')
      .select('*')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false }),
    supabase
      .from('diary_notes')
      .select('*')
      .eq('couple_id', coupleId)
      .order('created_at', { ascending: false }),
  ]);

  if (coupleRes.error || !coupleRes.data) return null;
  const coupleRow = coupleRes.data as CoupleRow;
  const foodRows = (foodsRes.data ?? []) as FoodRow[];
  const placeRows = (placesRes.data ?? []) as PlaceRow[];
  const noteRows = (notesRes.data ?? []) as NoteRow[];

  // Resolve all private Storage images in ONE batch round-trip
  const signedMap = await resolveCoupleImageUrlsBatch([
    coupleRow.partner_a_avatar,
    coupleRow.partner_b_avatar,
    ...foodRows.map((f) => f.image),
    ...placeRows.map((p) => p.image),
    ...noteRows.map((n) => n.image),
  ]);

  const rawProfile = mapCoupleRowToProfile(coupleRow);
  const profile: CoupleProfile = {
    ...rawProfile,
    partnerAAvatar: applyResolved(coupleRow.partner_a_avatar, signedMap),
    partnerBAvatar: applyResolved(coupleRow.partner_b_avatar, signedMap),
  };

  return {
    profile,
    inviteCode: coupleRow.invite_code,
    customCategories: Array.isArray(coupleRow.custom_categories)
      ? coupleRow.custom_categories
      : [],
    members: ((membersRes.data ?? []) as CoupleMemberRow[]).map(mapMemberRow),
    foods: foodRows.map((row) => ({
      ...mapFoodRow(row),
      image: applyResolved(row.image, signedMap),
    })),
    places: placeRows.map((row) => ({
      ...mapPlaceRow(row),
      image: applyResolved(row.image, signedMap),
    })),
    notes: noteRows.map((row) => ({
      ...mapNoteRow(row),
      image: applyResolved(row.image, signedMap),
    })),
  };
}

export async function syncCoupleProfile(
  coupleId: string,
  profile: CoupleProfile,
  customCategories: string[]
): Promise<CoupleProfile> {
  const [avatarA, avatarB] = await Promise.all([
    uploadCoupleImage(coupleId, 'avatars', profile.partnerAAvatar),
    uploadCoupleImage(coupleId, 'avatars', profile.partnerBAvatar),
  ]);

  await supabase
    .from('couples')
    .update({
      partner_a_name: profile.partnerAName,
      partner_a_avatar: toCanonicalStorageUri(avatarA.storageUri) ?? null,
      partner_b_name: profile.partnerBName,
      partner_b_avatar: toCanonicalStorageUri(avatarB.storageUri) ?? null,
      start_date: profile.startDate,
      couple_bio: profile.coupleBio ?? null,
      custom_categories: customCategories,
      updated_at: new Date().toISOString(),
    })
    .eq('id', coupleId);

  return {
    ...profile,
    partnerAAvatar: avatarA.displayUrl,
    partnerBAvatar: avatarB.displayUrl,
  };
}

export async function syncFoodUpsert(coupleId: string, item: FoodItem): Promise<FoodItem> {
  const uploaded = await uploadCoupleImage(coupleId, 'foods', item.image);
  await supabase
    .from('foods')
    .upsert(foodToRow(coupleId, item, uploaded.storageUri), { onConflict: 'id' });
  return { ...item, image: uploaded.displayUrl };
}

export async function syncFoodDelete(id: string): Promise<void> {
  await supabase.from('foods').delete().eq('id', id);
}

export async function syncPlaceUpsert(coupleId: string, item: PlaceItem): Promise<PlaceItem> {
  const uploaded = await uploadCoupleImage(coupleId, 'places', item.image);
  await supabase
    .from('places')
    .upsert(placeToRow(coupleId, item, uploaded.storageUri), { onConflict: 'id' });
  return { ...item, image: uploaded.displayUrl };
}

export async function syncPlaceDelete(id: string): Promise<void> {
  await supabase.from('places').delete().eq('id', id);
}

export async function syncNoteUpsert(coupleId: string, item: DiaryNote): Promise<DiaryNote> {
  const uploaded = await uploadCoupleImage(coupleId, 'notes', item.image);
  await supabase
    .from('diary_notes')
    .upsert(noteToRow(coupleId, item, uploaded.storageUri), { onConflict: 'id' });
  return { ...item, image: uploaded.displayUrl };
}

export async function syncNoteDelete(id: string): Promise<void> {
  await supabase.from('diary_notes').delete().eq('id', id);
}

export async function pushLocalBundleToCloud(
  coupleId: string,
  profile: CoupleProfile,
  foods: FoodItem[],
  places: PlaceItem[],
  notes: DiaryNote[],
  customCategories: string[]
): Promise<{
  profile: CoupleProfile;
  foods: FoodItem[];
  places: PlaceItem[];
  notes: DiaryNote[];
}> {
  const syncedProfile = await syncCoupleProfile(coupleId, profile, customCategories);

  const placePairs = await Promise.all(
    places.map(async (p) => {
      const up = await uploadCoupleImage(coupleId, 'places', p.image);
      return {
        row: placeToRow(coupleId, p, up.storageUri),
        ui: { ...p, image: up.displayUrl },
      };
    })
  );
  if (placePairs.length > 0) {
    await supabase.from('places').upsert(placePairs.map((x) => x.row), { onConflict: 'id' });
  }

  const foodPairs = await Promise.all(
    foods.map(async (f) => {
      const up = await uploadCoupleImage(coupleId, 'foods', f.image);
      return {
        row: foodToRow(coupleId, f, up.storageUri),
        ui: { ...f, image: up.displayUrl },
      };
    })
  );
  if (foodPairs.length > 0) {
    await supabase.from('foods').upsert(foodPairs.map((x) => x.row), { onConflict: 'id' });
  }

  const notePairs = await Promise.all(
    notes.map(async (n) => {
      const up = await uploadCoupleImage(coupleId, 'notes', n.image);
      return {
        row: noteToRow(coupleId, n, up.storageUri),
        ui: { ...n, image: up.displayUrl },
      };
    })
  );
  if (notePairs.length > 0) {
    await supabase.from('diary_notes').upsert(notePairs.map((x) => x.row), { onConflict: 'id' });
  }

  return {
    profile: syncedProfile,
    foods: foodPairs.map((x) => x.ui),
    places: placePairs.map((x) => x.ui),
    notes: notePairs.map((x) => x.ui),
  };
}

export function buildInviteLink(inviteCode: string): string {
  const code = inviteCode.trim().toUpperCase();
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/couple-sync?invite=${encodeURIComponent(code)}`;
  }
  return `lovejournal://couple-sync?invite=${encodeURIComponent(code)}`;
}

export function buildInviteShareText(
  inviteCode: string,
  partnerLabel: string,
  lang: 'vi' | 'en'
): string {
  const link = buildInviteLink(inviteCode);
  if (lang === 'en') {
    return `Join our shared Love Journal space 💕\nInvite code: ${inviteCode}\nOpen link: ${link}\n(From ${partnerLabel})`;
  }
  return `Vào không gian Nhật Ký Đôi Mình cùng nhé 💕\nMã mời: ${inviteCode}\nMở link: ${link}\n(Từ ${partnerLabel})`;
}
