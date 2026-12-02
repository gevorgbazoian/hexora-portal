"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  Locale,
  normalizeLocale,
} from "@/lib/i18n/types";
import {
  getDictionary,
  pickLocale,
  PortalDictionary,
} from "@/lib/i18n/dictionaries";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: PortalDictionary;
  tr: (hy: string, ru: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    setLocaleState(initialLocale);
  }, [initialLocale]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback(
    (nextRaw: Locale) => {
      const next = normalizeLocale(nextRaw);
      if (next === locale) return;
      setLocaleState(next);
      try {
        document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
        document.documentElement.lang = next;
      } catch {
        // ignore storage errors
      }
      router.refresh();
    },
    [locale, router],
  );

  const tr = useCallback(
    (hy: string, ru: string, en: string) => pickLocale(locale, hy, ru, en),
    [locale],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: getDictionary(locale),
      tr,
    }),
    [locale, setLocale, tr],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: "hy",
      setLocale: () => {},
      t: getDictionary("hy"),
      tr: (hy) => hy,
    };
  }
  return ctx;
}
