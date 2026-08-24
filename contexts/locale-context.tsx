import { getLocales } from 'expo-localization';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { localeTag, translate, type Locale, type TranslationParams } from '@/lib/i18n';
import { loadPersistedLocale, persistLocale } from '@/utils/locale-storage';

type LocaleContextValue = {
  locale: Locale;
  localeTag: string;
  ready: boolean;
  t: (key: string, params?: TranslationParams) => string;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  otherLocaleLabel: string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function resolveDeviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode?.toLowerCase();
  return code === 'de' ? 'de' : 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(resolveDeviceLocale);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void (async () => {
      const saved = await loadPersistedLocale();
      if (saved) setLocaleState(saved);
      setReady(true);
    })();
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    void persistLocale(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((current) => {
      const next: Locale = current === 'en' ? 'de' : 'en';
      void persistLocale(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams) => translate(locale, key, params),
    [locale],
  );

  const value = useMemo(
    () => ({
      locale,
      localeTag: localeTag(locale),
      ready,
      t,
      setLocale,
      toggleLocale,
      otherLocaleLabel: locale === 'en' ? 'Deutsch' : 'English',
    }),
    [locale, ready, setLocale, t, toggleLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}

export function useTranslation() {
  const { t, locale, localeTag, toggleLocale, otherLocaleLabel } = useLocale();
  return { t, locale, localeTag, toggleLocale, otherLocaleLabel };
}

export function cycleLabelFromLocale(locale: Locale, cycle: 'weekly' | 'monthly' | 'yearly'): string {
  return translate(locale, `goals.${cycle}`);
}
