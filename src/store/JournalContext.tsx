import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  CoupleProfile,
  DiaryNote,
  FoodItem,
  JournalExportPayload,
  PlaceItem,
} from '@/types/journal';
import { generateId } from '@/utils/dateLove';
import {
  createDefaultProfile,
  createSampleFoods,
  createSampleNotes,
  createSamplePlaces,
  DEFAULT_SETTINGS,
} from './seedData';
import { clearAllJournalStorage, readJson, STORAGE_KEYS, writeJson } from './storage';

type NewFoodInput = Omit<FoodItem, 'id' | 'createdAt' | 'updatedAt'>;
type NewPlaceInput = Omit<PlaceItem, 'id' | 'createdAt' | 'updatedAt'>;
type NewNoteInput = Omit<DiaryNote, 'id' | 'createdAt' | 'updatedAt'>;

interface JournalContextValue {
  isLoaded: boolean;
  profile: CoupleProfile;
  foods: FoodItem[];
  places: PlaceItem[];
  notes: DiaryNote[];
  settings: AppSettings;
  updateProfile: (patch: Partial<CoupleProfile>) => void;
  addFood: (input: NewFoodInput) => FoodItem;
  updateFood: (id: string, patch: Partial<NewFoodInput>) => void;
  deleteFood: (id: string) => void;
  toggleFoodFavorite: (id: string) => void;
  markFoodTried: (id: string) => void;
  addPlace: (input: NewPlaceInput) => PlaceItem;
  updatePlace: (id: string, patch: Partial<NewPlaceInput>) => void;
  deletePlace: (id: string) => void;
  togglePlaceFavorite: (id: string) => void;
  markPlaceVisited: (id: string) => void;
  addNote: (input: NewNoteInput) => DiaryNote;
  updateNote: (id: string, patch: Partial<NewNoteInput>) => void;
  deleteNote: (id: string) => void;
  addCustomCategory: (name: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  getExportPayload: () => JournalExportPayload;
  importAllData: (data: {
    profile: CoupleProfile;
    foods: FoodItem[];
    places: PlaceItem[];
    notes: DiaryNote[];
    settings?: AppSettings;
  }) => void;
  loadSampleData: () => void;
  resetAllData: () => Promise<void>;
}

const JournalContext = createContext<JournalContextValue | undefined>(undefined);

export function JournalProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [profile, setProfile] = useState<CoupleProfile>(createDefaultProfile);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [notes, setNotes] = useState<DiaryNote[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [p, f, pl, n, s] = await Promise.all([
        readJson<CoupleProfile>(STORAGE_KEYS.profile, createDefaultProfile()),
        readJson<FoodItem[]>(STORAGE_KEYS.foods, []),
        readJson<PlaceItem[]>(STORAGE_KEYS.places, []),
        readJson<DiaryNote[]>(STORAGE_KEYS.notes, []),
        readJson<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
      ]);
      if (!mounted) return;
      setProfile(p);
      setFoods(f);
      setPlaces(pl);
      setNotes(n);
      setSettings({ ...DEFAULT_SETTINGS, ...s });
      setIsLoaded(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistProfile = useCallback((next: CoupleProfile) => {
    setProfile(next);
    void writeJson(STORAGE_KEYS.profile, next);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<CoupleProfile>) => {
      setProfile((prev) => {
        const next = { ...prev, ...patch };
        void writeJson(STORAGE_KEYS.profile, next);
        return next;
      });
    },
    []
  );

  const addFood = useCallback((input: NewFoodInput): FoodItem => {
    const now = new Date().toISOString();
    const item: FoodItem = {
      ...input,
      id: generateId('food'),
      createdAt: now,
      updatedAt: now,
    };
    setFoods((prev) => {
      const next = [item, ...prev];
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
    return item;
  }, []);

  const updateFood = useCallback((id: string, patch: Partial<NewFoodInput>) => {
    const now = new Date().toISOString();
    setFoods((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: now } : f));
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
  }, []);

  const deleteFood = useCallback((id: string) => {
    setFoods((prev) => {
      const next = prev.filter((f) => f.id !== id);
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
  }, []);

  const toggleFoodFavorite = useCallback((id: string) => {
    const now = new Date().toISOString();
    setFoods((prev) => {
      const next = prev.map((f) =>
        f.id === id ? { ...f, isFavorite: !f.isFavorite, updatedAt: now } : f
      );
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
  }, []);

  const markFoodTried = useCallback((id: string) => {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    setFoods((prev) => {
      const next = prev.map((f) =>
        f.id === id
          ? { ...f, isWishlist: false, date: f.date || today, updatedAt: now }
          : f
      );
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
  }, []);

  const addPlace = useCallback((input: NewPlaceInput): PlaceItem => {
    const now = new Date().toISOString();
    const item: PlaceItem = {
      ...input,
      id: generateId('place'),
      createdAt: now,
      updatedAt: now,
    };
    setPlaces((prev) => {
      const next = [item, ...prev];
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
    return item;
  }, []);

  const updatePlace = useCallback((id: string, patch: Partial<NewPlaceInput>) => {
    const now = new Date().toISOString();
    setPlaces((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p));
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
  }, []);

  const deletePlace = useCallback((id: string) => {
    setPlaces((prev) => {
      const next = prev.filter((p) => p.id !== id);
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
    setFoods((prev) => {
      const next = prev.map((f) => (f.placeId === id ? { ...f, placeId: undefined } : f));
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
  }, []);

  const togglePlaceFavorite = useCallback((id: string) => {
    const now = new Date().toISOString();
    setPlaces((prev) => {
      const next = prev.map((p) =>
        p.id === id ? { ...p, isFavorite: !p.isFavorite, updatedAt: now } : p
      );
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
  }, []);

  const markPlaceVisited = useCallback((id: string) => {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    setPlaces((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? { ...p, isWishlist: false, visitDate: p.visitDate || today, updatedAt: now }
          : p
      );
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
  }, []);

  const addNote = useCallback((input: NewNoteInput): DiaryNote => {
    const now = new Date().toISOString();
    const item: DiaryNote = {
      ...input,
      id: generateId('note'),
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => {
      const next = [item, ...prev];
      void writeJson(STORAGE_KEYS.notes, next);
      return next;
    });
    return item;
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<NewNoteInput>) => {
    const now = new Date().toISOString();
    setNotes((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n));
      void writeJson(STORAGE_KEYS.notes, next);
      return next;
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      void writeJson(STORAGE_KEYS.notes, next);
      return next;
    });
  }, []);

  const addCustomCategory = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      if (prev.customCategories.includes(trimmed)) return prev;
      const next = { ...prev, customCategories: [...prev.customCategories, trimmed] };
      void writeJson(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void writeJson(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const getExportPayload = useCallback((): JournalExportPayload => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      foods,
      places,
      notes,
      settings,
    };
  }, [profile, foods, places, notes, settings]);

  const importAllData = useCallback(
    (data: {
      profile: CoupleProfile;
      foods: FoodItem[];
      places: PlaceItem[];
      notes: DiaryNote[];
      settings?: AppSettings;
    }) => {
      persistProfile(data.profile);
      setFoods(data.foods);
      setPlaces(data.places);
      setNotes(data.notes);
      void writeJson(STORAGE_KEYS.foods, data.foods);
      void writeJson(STORAGE_KEYS.places, data.places);
      void writeJson(STORAGE_KEYS.notes, data.notes);
      if (data.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...data.settings };
        setSettings(merged);
        void writeJson(STORAGE_KEYS.settings, merged);
      }
    },
    [persistProfile]
  );

  const loadSampleData = useCallback(() => {
    const sPlaces = createSamplePlaces();
    const sFoods = createSampleFoods();
    const sNotes = createSampleNotes();

    setPlaces((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const next = [...sPlaces.filter((p) => !existingIds.has(p.id)), ...prev];
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
    setFoods((prev) => {
      const existingIds = new Set(prev.map((f) => f.id));
      const next = [...sFoods.filter((f) => !existingIds.has(f.id)), ...prev];
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
    setNotes((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const next = [...sNotes.filter((n) => !existingIds.has(n.id)), ...prev];
      void writeJson(STORAGE_KEYS.notes, next);
      return next;
    });
  }, []);

  const resetAllData = useCallback(async () => {
    await clearAllJournalStorage();
    setProfile(createDefaultProfile());
    setFoods([]);
    setPlaces([]);
    setNotes([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo<JournalContextValue>(
    () => ({
      isLoaded,
      profile,
      foods,
      places,
      notes,
      settings,
      updateProfile,
      addFood,
      updateFood,
      deleteFood,
      toggleFoodFavorite,
      markFoodTried,
      addPlace,
      updatePlace,
      deletePlace,
      togglePlaceFavorite,
      markPlaceVisited,
      addNote,
      updateNote,
      deleteNote,
      addCustomCategory,
      updateSettings,
      getExportPayload,
      importAllData,
      loadSampleData,
      resetAllData,
    }),
    [
      isLoaded,
      profile,
      foods,
      places,
      notes,
      settings,
      updateProfile,
      addFood,
      updateFood,
      deleteFood,
      toggleFoodFavorite,
      markFoodTried,
      addPlace,
      updatePlace,
      deletePlace,
      togglePlaceFavorite,
      markPlaceVisited,
      addNote,
      updateNote,
      deleteNote,
      addCustomCategory,
      updateSettings,
      getExportPayload,
      importAllData,
      loadSampleData,
      resetAllData,
    ]
  );

  return <JournalContext.Provider value={value}>{children}</JournalContext.Provider>;
}

export function useJournal(): JournalContextValue {
  const ctx = useContext(JournalContext);
  if (!ctx) {
    throw new Error('useJournal must be used within a JournalProvider');
  }
  return ctx;
}
