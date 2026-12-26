import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import {
  AppSettings,
  CoupleProfile,
  DiaryNote,
  FoodItem,
  JournalExportPayload,
  PlaceItem,
} from '@/types/journal';

export const STORAGE_KEYS = {
  profile: '@lovejournal/profile',
  foods: '@lovejournal/foods',
  places: '@lovejournal/places',
  notes: '@lovejournal/notes',
  settings: '@lovejournal/settings',
} as const;

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues silently; caller handles UX if needed
  }
}

export async function clearAllJournalStorage(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerWebDownload(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportJournalJson(payload: JournalExportPayload): Promise<boolean> {
  const content = JSON.stringify(payload, null, 2);
  const dateTag = new Date().toISOString().slice(0, 10);
  if (Platform.OS === 'web') {
    triggerWebDownload(
      `love-journal-backup-${dateTag}.json`,
      content,
      'application/json;charset=utf-8'
    );
    return true;
  }
  try {
    await Share.share({
      title: `Love Journal Backup ${dateTag}`,
      message: content,
    });
    return true;
  } catch {
    return false;
  }
}

export async function exportJournalCsv(foods: FoodItem[], places: PlaceItem[]): Promise<boolean> {
  const header = [
    'Type',
    'Name',
    'Category',
    'Rating',
    'Date',
    'Address',
    'Lat',
    'Lng',
    'Tags',
    'Favorite',
    'Wishlist',
    'Notes',
  ].join(',');

  const foodRows = foods.map((f) =>
    [
      'Food',
      f.name,
      '',
      f.rating,
      f.date ?? '',
      '',
      '',
      '',
      f.tags.join('; '),
      f.isFavorite ? 'Yes' : 'No',
      f.isWishlist ? 'Yes' : 'No',
      f.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const placeRows = places.map((p) =>
    [
      'Place',
      p.name,
      p.category,
      p.rating,
      p.visitDate ?? '',
      p.address ?? '',
      p.lat ?? '',
      p.lng ?? '',
      p.tags.join('; '),
      p.isFavorite ? 'Yes' : 'No',
      p.isWishlist ? 'Yes' : 'No',
      p.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csv = '\uFEFF' + [header, ...foodRows, ...placeRows].join('\n');
  const dateTag = new Date().toISOString().slice(0, 10);

  if (Platform.OS === 'web') {
    triggerWebDownload(`love-journal-export-${dateTag}.csv`, csv, 'text/csv;charset=utf-8');
    return true;
  }
  try {
    await Share.share({
      title: `Love Journal CSV ${dateTag}`,
      message: csv,
    });
    return true;
  } catch {
    return false;
  }
}

export function parseAndValidateImport(rawText: string): {
  ok: true;
  data: {
    profile: CoupleProfile;
    foods: FoodItem[];
    places: PlaceItem[];
    notes: DiaryNote[];
    settings?: AppSettings;
  };
} | { ok: false } {
  try {
    const parsed = JSON.parse(rawText) as Partial<JournalExportPayload>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.profile ||
      !Array.isArray(parsed.foods) ||
      !Array.isArray(parsed.places) ||
      !Array.isArray(parsed.notes)
    ) {
      return { ok: false };
    }
    return {
      ok: true,
      data: {
        profile: parsed.profile,
        foods: parsed.foods,
        places: parsed.places,
        notes: parsed.notes,
        settings: parsed.settings,
      },
    };
  } catch {
    return { ok: false };
  }
}
