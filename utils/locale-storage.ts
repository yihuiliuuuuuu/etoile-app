import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Locale } from '@/lib/i18n';

const STORAGE_KEY = 'etoile_locale_v1';

export async function loadPersistedLocale(): Promise<Locale | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw === 'de' || raw === 'en' ? raw : null;
  } catch {
    return null;
  }
}

export async function persistLocale(locale: Locale): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* keep in-memory locale */
  }
}
