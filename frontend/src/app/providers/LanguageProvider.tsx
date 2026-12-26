import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { translate, type LanguageCode, type MessageKey } from '../../lib/i18n';

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (key: MessageKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const storageKey = 'relayvault.language';
const supportedLanguages: readonly LanguageCode[] = ['am', 'om', 'ti', 'en'];

const isLanguageCode = (value: string | null): value is LanguageCode =>
  value !== null && supportedLanguages.includes(value as LanguageCode);

const readStoredLanguage = (): LanguageCode => {
  if (typeof window === 'undefined') return 'en';
  try {
    const value = window.localStorage.getItem(storageKey);
    return isLanguageCode(value) ? value : 'en';
  } catch {
    return 'en';
  }
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<LanguageCode>(readStoredLanguage);

  const setLanguage = useCallback((nextLanguage: LanguageCode) => {
    setLanguageState(nextLanguage);
    document.documentElement.lang = nextLanguage;
    try {
      window.localStorage.setItem(storageKey, nextLanguage);
    } catch {
      // Keep the current page language even when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const syncStoredLanguage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      const nextLanguage = isLanguageCode(event.newValue) ? event.newValue : 'en';
      setLanguageState(nextLanguage);
      document.documentElement.lang = nextLanguage;
    };
    window.addEventListener('storage', syncStoredLanguage);
    return () => window.removeEventListener('storage', syncStoredLanguage);
  }, []);

  const t = useCallback((key: MessageKey) => translate(language, key), [language]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
