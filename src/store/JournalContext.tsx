import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppSettings,
  CoupleProfile,
  DiaryNote,
  FoodItem,
  JournalExportPayload,
  PlaceItem,
} from '@/types/journal';
import { generateId } from '@/utils/dateLove';
import { supabase } from '@/lib/supabase';
import {
  CoupleRow,
  fetchCoupleBundle,
  FoodRow,
  mapCoupleRowToProfile,
  mapFoodRow,
  mapNoteRow,
  mapPlaceRow,
  NoteRow,
  PlaceRow,
  pushLocalBundleToCloud,
  resolveFoodImage,
  resolveNoteImage,
  resolvePlaceImage,
  resolveProfileImages,
  syncCoupleProfile,
  syncFoodDelete,
  syncFoodUpsert,
  syncNoteDelete,
  syncNoteUpsert,
  syncPlaceDelete,
  syncPlaceUpsert,
} from '@/lib/cloudSync';
import { useAuth } from './AuthContext';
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
  pushCurrentLocalToCloud: (targetCoupleId: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

const JournalContext = createContext<JournalContextValue | undefined>(undefined);

export function JournalProvider({ children }: { children: React.ReactNode }) {
  const { coupleId, isConfigured, setSyncStatus, setCoupleMeta, refreshSpace } = useAuth();

  const [isLoaded, setIsLoaded] = useState(false);
  const [profile, setProfile] = useState<CoupleProfile>(createDefaultProfile);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [notes, setNotes] = useState<DiaryNote[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const profileRef = useRef(profile);
  const foodsRef = useRef(foods);
  const placesRef = useRef(places);
  const notesRef = useRef(notes);
  const settingsRef = useRef(settings);
  const skipInitialPullForCoupleRef = useRef<string | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    foodsRef.current = foods;
  }, [foods]);
  useEffect(() => {
    placesRef.current = places;
  }, [places]);
  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // 1. Hydrate local offline cache first
  useEffect(() => {
    let mounted = true;
    void (async () => {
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

  const pullCoupleFromCloud = useCallback(
    async (targetCoupleId: string) => {
      if (!isConfigured || !targetCoupleId) return;
      setSyncStatus('syncing');
      try {
        const bundle = await fetchCoupleBundle(targetCoupleId);
        if (!bundle) {
          setSyncStatus('error');
          return;
        }
        setCoupleMeta({ inviteCode: bundle.inviteCode, members: bundle.members });
        setProfile(bundle.profile);
        setFoods(bundle.foods);
        setPlaces(bundle.places);
        setNotes(bundle.notes);
        void writeJson(STORAGE_KEYS.profile, bundle.profile);
        void writeJson(STORAGE_KEYS.foods, bundle.foods);
        void writeJson(STORAGE_KEYS.places, bundle.places);
        void writeJson(STORAGE_KEYS.notes, bundle.notes);

        setSettings((prev) => {
          const next = { ...prev, customCategories: bundle.customCategories };
          void writeJson(STORAGE_KEYS.settings, next);
          return next;
        });
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    },
    [isConfigured, setCoupleMeta, setSyncStatus]
  );

  // 2. Pull cloud data + subscribe to Realtime when coupleId is active
  useEffect(() => {
    if (!isConfigured || !isLoaded || !coupleId) return;

    if (skipInitialPullForCoupleRef.current === coupleId) {
      skipInitialPullForCoupleRef.current = null;
    } else {
      void pullCoupleFromCloud(coupleId);
    }

    const channel = supabase
      .channel(`couple-sync-${coupleId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couples', filter: `id=eq.${coupleId}` },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            const row = payload.new as CoupleRow;
            const rawProfile = mapCoupleRowToProfile(row);
            setCoupleMeta({ inviteCode: row.invite_code });
            if (Array.isArray(row.custom_categories)) {
              setSettings((prev) => {
                const next = { ...prev, customCategories: row.custom_categories ?? [] };
                void writeJson(STORAGE_KEYS.settings, next);
                return next;
              });
            }
            void resolveProfileImages(rawProfile).then((nextProfile) => {
              setProfile(nextProfile);
              void writeJson(STORAGE_KEYS.profile, nextProfile);
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_members', filter: `couple_id=eq.${coupleId}` },
        () => {
          void refreshSpace();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'foods', filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as { id?: string };
            if (!oldRow?.id) return;
            setFoods((prev) => {
              const next = prev.filter((f) => f.id !== oldRow.id);
              void writeJson(STORAGE_KEYS.foods, next);
              return next;
            });
          } else {
            const rawMapped = mapFoodRow(payload.new as FoodRow);
            void resolveFoodImage(rawMapped).then((mapped) => {
              setFoods((prev) => {
                const exists = prev.some((f) => f.id === mapped.id);
                const next = exists
                  ? prev.map((f) => (f.id === mapped.id ? mapped : f))
                  : [mapped, ...prev];
                void writeJson(STORAGE_KEYS.foods, next);
                return next;
              });
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'places', filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as { id?: string };
            if (!oldRow?.id) return;
            setPlaces((prev) => {
              const next = prev.filter((p) => p.id !== oldRow.id);
              void writeJson(STORAGE_KEYS.places, next);
              return next;
            });
          } else {
            const rawMapped = mapPlaceRow(payload.new as PlaceRow);
            void resolvePlaceImage(rawMapped).then((mapped) => {
              setPlaces((prev) => {
                const exists = prev.some((p) => p.id === mapped.id);
                const next = exists
                  ? prev.map((p) => (p.id === mapped.id ? mapped : p))
                  : [mapped, ...prev];
                void writeJson(STORAGE_KEYS.places, next);
                return next;
              });
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'diary_notes', filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as { id?: string };
            if (!oldRow?.id) return;
            setNotes((prev) => {
              const next = prev.filter((n) => n.id !== oldRow.id);
              void writeJson(STORAGE_KEYS.notes, next);
              return next;
            });
          } else {
            const rawMapped = mapNoteRow(payload.new as NoteRow);
            void resolveNoteImage(rawMapped).then((mapped) => {
              setNotes((prev) => {
                const exists = prev.some((n) => n.id === mapped.id);
                const next = exists
                  ? prev.map((n) => (n.id === mapped.id ? mapped : n))
                  : [mapped, ...prev];
                void writeJson(STORAGE_KEYS.notes, next);
                return next;
              });
            });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [coupleId, isConfigured, isLoaded, pullCoupleFromCloud, refreshSpace, setCoupleMeta]);

  const runCloudTask = useCallback(
    async (task: () => Promise<void>) => {
      if (!isConfigured || !coupleId) return;
      setSyncStatus('syncing');
      try {
        await task();
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    },
    [coupleId, isConfigured, setSyncStatus]
  );

  const persistProfile = useCallback((next: CoupleProfile) => {
    setProfile(next);
    void writeJson(STORAGE_KEYS.profile, next);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<CoupleProfile>) => {
      const next = { ...profileRef.current, ...patch };
      setProfile(next);
      void writeJson(STORAGE_KEYS.profile, next);
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncCoupleProfile(
            coupleId,
            next,
            settingsRef.current.customCategories
          );
          if (
            synced.partnerAAvatar !== next.partnerAAvatar ||
            synced.partnerBAvatar !== next.partnerBAvatar
          ) {
            setProfile(synced);
            void writeJson(STORAGE_KEYS.profile, synced);
          }
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const addFood = useCallback(
    (input: NewFoodInput): FoodItem => {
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
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncFoodUpsert(coupleId, item);
          if (synced.image !== item.image) {
            setFoods((prev) => {
              const next = prev.map((f) => (f.id === synced.id ? synced : f));
              void writeJson(STORAGE_KEYS.foods, next);
              return next;
            });
          }
        });
      }
      return item;
    },
    [coupleId, runCloudTask]
  );

  const updateFood = useCallback(
    (id: string, patch: Partial<NewFoodInput>) => {
      const existing = foodsRef.current.find((f) => f.id === id);
      if (!existing) return;
      const updatedItem: FoodItem = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      setFoods((prev) => {
        const next = prev.map((f) => (f.id === id ? updatedItem : f));
        void writeJson(STORAGE_KEYS.foods, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncFoodUpsert(coupleId, updatedItem);
          if (synced.image !== updatedItem.image) {
            setFoods((prev) => {
              const next = prev.map((f) => (f.id === synced.id ? synced : f));
              void writeJson(STORAGE_KEYS.foods, next);
              return next;
            });
          }
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const deleteFood = useCallback(
    (id: string) => {
      setFoods((prev) => {
        const next = prev.filter((f) => f.id !== id);
        void writeJson(STORAGE_KEYS.foods, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(() => syncFoodDelete(id));
      }
    },
    [coupleId, runCloudTask]
  );

  const toggleFoodFavorite = useCallback(
    (id: string) => {
      const existing = foodsRef.current.find((f) => f.id === id);
      if (!existing) return;
      const updatedItem: FoodItem = {
        ...existing,
        isFavorite: !existing.isFavorite,
        updatedAt: new Date().toISOString(),
      };
      setFoods((prev) => {
        const next = prev.map((f) => (f.id === id ? updatedItem : f));
        void writeJson(STORAGE_KEYS.foods, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncFoodUpsert(coupleId, updatedItem);
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const markFoodTried = useCallback(
    (id: string) => {
      const existing = foodsRef.current.find((f) => f.id === id);
      if (!existing) return;
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      const updatedItem: FoodItem = {
        ...existing,
        isWishlist: false,
        date: existing.date || today,
        updatedAt: now,
      };
      setFoods((prev) => {
        const next = prev.map((f) => (f.id === id ? updatedItem : f));
        void writeJson(STORAGE_KEYS.foods, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncFoodUpsert(coupleId, updatedItem);
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const addPlace = useCallback(
    (input: NewPlaceInput): PlaceItem => {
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
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncPlaceUpsert(coupleId, item);
          if (synced.image !== item.image) {
            setPlaces((prev) => {
              const next = prev.map((p) => (p.id === synced.id ? synced : p));
              void writeJson(STORAGE_KEYS.places, next);
              return next;
            });
          }
        });
      }
      return item;
    },
    [coupleId, runCloudTask]
  );

  const updatePlace = useCallback(
    (id: string, patch: Partial<NewPlaceInput>) => {
      const existing = placesRef.current.find((p) => p.id === id);
      if (!existing) return;
      const updatedItem: PlaceItem = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      setPlaces((prev) => {
        const next = prev.map((p) => (p.id === id ? updatedItem : p));
        void writeJson(STORAGE_KEYS.places, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncPlaceUpsert(coupleId, updatedItem);
          if (synced.image !== updatedItem.image) {
            setPlaces((prev) => {
              const next = prev.map((p) => (p.id === synced.id ? synced : p));
              void writeJson(STORAGE_KEYS.places, next);
              return next;
            });
          }
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const deletePlace = useCallback(
    (id: string) => {
      setPlaces((prev) => {
        const next = prev.filter((p) => p.id !== id);
        void writeJson(STORAGE_KEYS.places, next);
        return next;
      });
      const affectedFoods: FoodItem[] = [];
      setFoods((prev) => {
        const next = prev.map((f) => {
          if (f.placeId !== id) return f;
          const updated = { ...f, placeId: undefined, updatedAt: new Date().toISOString() };
          affectedFoods.push(updated);
          return updated;
        });
        void writeJson(STORAGE_KEYS.foods, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncPlaceDelete(id);
          await Promise.all(affectedFoods.map((f) => syncFoodUpsert(coupleId, f)));
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const togglePlaceFavorite = useCallback(
    (id: string) => {
      const existing = placesRef.current.find((p) => p.id === id);
      if (!existing) return;
      const updatedItem: PlaceItem = {
        ...existing,
        isFavorite: !existing.isFavorite,
        updatedAt: new Date().toISOString(),
      };
      setPlaces((prev) => {
        const next = prev.map((p) => (p.id === id ? updatedItem : p));
        void writeJson(STORAGE_KEYS.places, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncPlaceUpsert(coupleId, updatedItem);
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const markPlaceVisited = useCallback(
    (id: string) => {
      const existing = placesRef.current.find((p) => p.id === id);
      if (!existing) return;
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      const updatedItem: PlaceItem = {
        ...existing,
        isWishlist: false,
        visitDate: existing.visitDate || today,
        updatedAt: now,
      };
      setPlaces((prev) => {
        const next = prev.map((p) => (p.id === id ? updatedItem : p));
        void writeJson(STORAGE_KEYS.places, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncPlaceUpsert(coupleId, updatedItem);
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const addNote = useCallback(
    (input: NewNoteInput): DiaryNote => {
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
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncNoteUpsert(coupleId, item);
          if (synced.image !== item.image) {
            setNotes((prev) => {
              const next = prev.map((n) => (n.id === synced.id ? synced : n));
              void writeJson(STORAGE_KEYS.notes, next);
              return next;
            });
          }
        });
      }
      return item;
    },
    [coupleId, runCloudTask]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<NewNoteInput>) => {
      const existing = notesRef.current.find((n) => n.id === id);
      if (!existing) return;
      const updatedItem: DiaryNote = { ...existing, ...patch, updatedAt: new Date().toISOString() };
      setNotes((prev) => {
        const next = prev.map((n) => (n.id === id ? updatedItem : n));
        void writeJson(STORAGE_KEYS.notes, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await syncNoteUpsert(coupleId, updatedItem);
          if (synced.image !== updatedItem.image) {
            setNotes((prev) => {
              const next = prev.map((n) => (n.id === synced.id ? synced : n));
              void writeJson(STORAGE_KEYS.notes, next);
              return next;
            });
          }
        });
      }
    },
    [coupleId, runCloudTask]
  );

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        void writeJson(STORAGE_KEYS.notes, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(() => syncNoteDelete(id));
      }
    },
    [coupleId, runCloudTask]
  );

  const addCustomCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (settingsRef.current.customCategories.includes(trimmed)) return;
      const nextCategories = [...settingsRef.current.customCategories, trimmed];
      setSettings((prev) => {
        if (prev.customCategories.includes(trimmed)) return prev;
        const next = { ...prev, customCategories: nextCategories };
        void writeJson(STORAGE_KEYS.settings, next);
        return next;
      });
      if (coupleId) {
        void runCloudTask(async () => {
          await syncCoupleProfile(coupleId, profileRef.current, nextCategories);
        });
      }
    },
    [coupleId, runCloudTask]
  );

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

  const pushCurrentLocalToCloud = useCallback(
    async (targetCoupleId: string) => {
      if (!isConfigured || !targetCoupleId) return;
      skipInitialPullForCoupleRef.current = targetCoupleId;
      setSyncStatus('syncing');
      try {
        const synced = await pushLocalBundleToCloud(
          targetCoupleId,
          profileRef.current,
          foodsRef.current,
          placesRef.current,
          notesRef.current,
          settingsRef.current.customCategories
        );
        setProfile(synced.profile);
        setFoods(synced.foods);
        setPlaces(synced.places);
        setNotes(synced.notes);
        void writeJson(STORAGE_KEYS.profile, synced.profile);
        void writeJson(STORAGE_KEYS.foods, synced.foods);
        void writeJson(STORAGE_KEYS.places, synced.places);
        void writeJson(STORAGE_KEYS.notes, synced.notes);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    },
    [isConfigured, setSyncStatus]
  );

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
      const nextSettings = data.settings
        ? { ...DEFAULT_SETTINGS, ...data.settings }
        : settingsRef.current;
      if (data.settings) {
        setSettings(nextSettings);
        void writeJson(STORAGE_KEYS.settings, nextSettings);
      }
      if (coupleId) {
        void runCloudTask(async () => {
          const synced = await pushLocalBundleToCloud(
            coupleId,
            data.profile,
            data.foods,
            data.places,
            data.notes,
            nextSettings.customCategories
          );
          setProfile(synced.profile);
          setFoods(synced.foods);
          setPlaces(synced.places);
          setNotes(synced.notes);
          void writeJson(STORAGE_KEYS.profile, synced.profile);
          void writeJson(STORAGE_KEYS.foods, synced.foods);
          void writeJson(STORAGE_KEYS.places, synced.places);
          void writeJson(STORAGE_KEYS.notes, synced.notes);
        });
      }
    },
    [coupleId, persistProfile, runCloudTask]
  );

  const loadSampleData = useCallback(() => {
    const sPlaces = createSamplePlaces();
    const sFoods = createSampleFoods();
    const sNotes = createSampleNotes();

    const addedPlaces: PlaceItem[] = [];
    const addedFoods: FoodItem[] = [];
    const addedNotes: DiaryNote[] = [];

    setPlaces((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = sPlaces.filter((p) => !existingIds.has(p.id));
      addedPlaces.push(...fresh);
      const next = [...fresh, ...prev];
      void writeJson(STORAGE_KEYS.places, next);
      return next;
    });
    setFoods((prev) => {
      const existingIds = new Set(prev.map((f) => f.id));
      const fresh = sFoods.filter((f) => !existingIds.has(f.id));
      addedFoods.push(...fresh);
      const next = [...fresh, ...prev];
      void writeJson(STORAGE_KEYS.foods, next);
      return next;
    });
    setNotes((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const fresh = sNotes.filter((n) => !existingIds.has(n.id));
      addedNotes.push(...fresh);
      const next = [...fresh, ...prev];
      void writeJson(STORAGE_KEYS.notes, next);
      return next;
    });

    if (coupleId) {
      void runCloudTask(async () => {
        await Promise.all([
          ...addedPlaces.map((p) => syncPlaceUpsert(coupleId, p)),
          ...addedFoods.map((f) => syncFoodUpsert(coupleId, f)),
          ...addedNotes.map((n) => syncNoteUpsert(coupleId, n)),
        ]);
      });
    }
  }, [coupleId, runCloudTask]);

  const resetAllData = useCallback(async () => {
    await clearAllJournalStorage();
    setProfile(createDefaultProfile());
    setFoods([]);
    setPlaces([]);
    setNotes([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const syncNow = useCallback(async () => {
    if (coupleId) {
      await pullCoupleFromCloud(coupleId);
    }
  }, [coupleId, pullCoupleFromCloud]);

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
      pushCurrentLocalToCloud,
      syncNow,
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
      pushCurrentLocalToCloud,
      syncNow,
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
