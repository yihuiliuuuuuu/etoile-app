import { de } from '@/constants/i18n/de';
import { en } from '@/constants/i18n/en';

export type Locale = 'en' | 'de';
export type TranslationParams = Record<string, string | number>;

const dictionaries = { en, de } as const;

function getNested(obj: Record<string, unknown>, path: string): string | undefined {
  const value = path.split('.').reduce<unknown>((current, key) => {
    if (current && typeof current === 'object' && key in (current as Record<string, unknown>)) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
  return typeof value === 'string' ? value : undefined;
}

export function translate(locale: Locale, key: string, params?: TranslationParams): string {
  const template = getNested(dictionaries[locale], key) ?? getNested(dictionaries.en, key) ?? key;
  if (!params) return template;
  return Object.entries(params).reduce(
    (text, [param, value]) => text.replaceAll(`{${param}}`, String(value)),
    template,
  );
}

export function localeTag(locale: Locale): string {
  return locale === 'de' ? 'de-DE' : 'en-US';
}
