export interface CoupleProfile {
  partnerAName: string;
  partnerAAvatar?: string;
  partnerBName: string;
  partnerBAvatar?: string;
  startDate: string; // YYYY-MM-DD
  coupleBio?: string;
  onboarded: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  image?: string;
  notes?: string;
  rating: number; // 1..5
  date?: string; // YYYY-MM-DD
  tags: string[];
  placeId?: string;
  isFavorite: boolean;
  isWishlist: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type PlaceCategory = 'food' | 'fun' | 'cafe' | 'other' | string;

export interface PlaceItem {
  id: string;
  name: string;
  category: PlaceCategory;
  address?: string;
  lat?: number;
  lng?: number;
  image?: string;
  notes?: string;
  rating: number; // 1..5
  visitDate?: string; // YYYY-MM-DD
  tags: string[];
  isFavorite: boolean;
  isWishlist: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface DiaryNote {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string;
  mood: string;
  image?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface AppSettings {
  theme: 'light' | 'dark';
  language: 'vi' | 'en';
  customCategories: string[];
}

export interface JournalExportPayload {
  version: 1;
  exportedAt: string;
  profile: CoupleProfile;
  foods: FoodItem[];
  places: PlaceItem[];
  notes: DiaryNote[];
  settings: AppSettings;
}

export interface LoveDuration {
  totalDays: number;
  hours: number;
  minutes: number;
  years: number;
  months: number;
  remainingDays: number;
}

export interface MilestoneInfo {
  id: string;
  labelVi: string;
  labelEn: string;
  days: number;
  targetDate: string; // YYYY-MM-DD
  daysRemaining: number;
  achieved: boolean;
  icon: string;
}
