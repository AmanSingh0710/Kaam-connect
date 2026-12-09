import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import { TRANSLATIONS } from '../utils/constants';

const LanguageContext = createContext(null);
const LANGUAGE_KEY = 'kaamconnect_language';
const SUPPORTED_LANGUAGES = ['en', 'hi'];

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('en');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadLanguage() {
      try {
        const savedLanguage = await SecureStore.getItemAsync(LANGUAGE_KEY);
        if (mounted && SUPPORTED_LANGUAGES.includes(savedLanguage)) {
          setLanguageState(savedLanguage);
        }
      } catch {
        // Fallback to default English language.
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadLanguage();
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (newLanguage) => {
    if (!SUPPORTED_LANGUAGES.includes(newLanguage)) return;

    setLanguageState(newLanguage);

    try {
      await SecureStore.setItemAsync(LANGUAGE_KEY, newLanguage);
    } catch {
      console.warn('Language preference could not be saved.');
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((previous) => {
      const next = previous === 'en' ? 'hi' : 'en';
      SecureStore.setItemAsync(LANGUAGE_KEY, next).catch(() => {
        console.warn('Language preference could not be saved.');
      });
      return next;
    });
  }, []);

  const t = useCallback(
    (key) => TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en?.[key] ?? key,
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t, loading }),
    [language, setLanguage, toggleLanguage, t, loading]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return context;
}