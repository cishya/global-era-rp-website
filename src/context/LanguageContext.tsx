import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  LANGUAGES,
  TRANSLATIONS,
  type LanguageCode,
  type SiteTranslations,
} from '../i18n/translations';

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: SiteTranslations;
}

const STORAGE_KEY = 'ge_rp_lang';

const LanguageContext = createContext<LanguageContextValue | null>(null);

function detectInitialLang(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (saved && LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
    const browserPrefix = navigator.language?.slice(0, 2).toLowerCase() as LanguageCode;
    if (LANGUAGES.some((l) => l.code === browserPrefix)) {
      return browserPrefix;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(detectInitialLang);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage access errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
