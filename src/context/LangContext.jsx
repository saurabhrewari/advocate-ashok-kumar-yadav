import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { TRANSLATIONS } from '../data/translations';

const STORAGE_KEY = 'aky_lang';
const LangContext = createContext(null);

function readInitialLang() {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch {
    // Ignore storage access errors in private browsing modes
  }
  return 'en';
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);

  const setLang = useCallback((next) => {
    const valid = next === 'hi' ? 'hi' : 'en';
    setLangState(valid);
    try {
      window.localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'hi' : 'en');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      isHindi: lang === 'hi',
      t: TRANSLATIONS[lang] || TRANSLATIONS.en,
    }),
    [lang, setLang, toggleLang]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      toggleLang: () => {},
      isHindi: false,
      t: TRANSLATIONS.en,
    };
  }
  return ctx;
}
