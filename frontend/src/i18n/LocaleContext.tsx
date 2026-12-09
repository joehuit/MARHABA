"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ar } from "./locales/ar";
import { de } from "./locales/de";
import { en } from "./locales/en";
import { fr } from "./locales/fr";
import { Locale, SUPPORTED_LOCALES, TranslationDict } from "./types";

const DICTIONARIES: Record<Locale, TranslationDict> = { de, en, fr, ar };
const STORAGE_KEY = "marhaba_locale";

function isValidLocale(val: string | null | undefined): val is Locale {
  return val === "de" || val === "en" || val === "fr" || val === "ar";
}

interface LocaleContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  t: TranslationDict;
  setLocale: (next: Locale) => void;
  formatMoney: (amount: string | number) => string;
  formatDate: (iso?: string | null) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("de");

  // Hydrate persisted locale (URL ?lang= takes priority, then localStorage, then cookie, default "de")
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const queryLang = params.get("lang");
    if (isValidLocale(queryLang)) {
      setLocaleState(queryLang);
      window.localStorage.setItem(STORAGE_KEY, queryLang);
      document.cookie = `${STORAGE_KEY}=${queryLang}; path=/; max-age=31536000; SameSite=Lax`;
      return;
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLocale(stored)) {
      setLocaleState(stored);
      return;
    }
    const match = document.cookie.match(/(?:^|; )marhaba_locale=(de|en|fr|ar)/);
    if (match && isValidLocale(match[1])) {
      setLocaleState(match[1]);
    }
  }, []);

  // Apply lang & dir immediately on <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    const meta = SUPPORTED_LOCALES.find((l) => l.code === locale) || SUPPORTED_LOCALES[0];
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
  }, []);

  const value = useMemo<LocaleContextValue>(() => {
    const meta = SUPPORTED_LOCALES.find((l) => l.code === locale) || SUPPORTED_LOCALES[0];
    const bcp47 = meta.code === "ar" ? "de-DE" : meta.bcp47;
    return {
      locale,
      dir: meta.dir,
      isRtl: meta.dir === "rtl",
      t: DICTIONARIES[locale],
      setLocale,
      formatMoney: (amount: string | number) => {
        const num = typeof amount === "string" ? parseFloat(amount) : amount;
        if (Number.isNaN(num)) return "0,00 €";
        return new Intl.NumberFormat(bcp47, {
          style: "currency",
          currency: "EUR",
        }).format(num);
      },
      formatDate: (iso?: string | null) => {
        if (!iso) return "—";
        try {
          return new Intl.DateTimeFormat(meta.bcp47, {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Europe/Berlin",
          }).format(new Date(iso));
        } catch {
          return iso;
        }
      },
    };
  }, [locale, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return ctx;
}
