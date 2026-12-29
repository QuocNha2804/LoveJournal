import React, { createContext, useContext, useMemo } from 'react';
import { Language, translations, Translations } from './translations';
import { useJournal } from '@/store/JournalContext';

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { settings, updateSettings } = useJournal();
  const lang = settings.language;

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang: (next) => updateSettings({ language: next }),
      t: translations[lang] as Translations,
    }),
    [lang, updateSettings]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
