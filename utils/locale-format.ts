import type { Locale } from '@/lib/i18n';
import { localeTag } from '@/lib/i18n';

export function formatSheetDate(d: Date, locale: Locale) {
  return d.toLocaleDateString(localeTag(locale), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(d: Date, locale: Locale) {
  return d.toLocaleDateString(localeTag(locale), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthLong(d: Date, locale: Locale) {
  return d.toLocaleDateString(localeTag(locale), { month: 'long' });
}

export function formatMonthShort(d: Date, locale: Locale) {
  return d.toLocaleDateString(localeTag(locale), { month: 'short' });
}

export function formatTime24(d: Date, locale: Locale) {
  return d.toLocaleTimeString(localeTag(locale), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatMonthWeekLabel(d: Date, locale: Locale): { month: string; week: number } {
  const month = formatMonthLong(d, locale);
  const week = Math.ceil(d.getDate() / 7);
  return { month, week };
}

export function formatWeekRange(weekStart: Date, locale: Locale): string {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const tag = localeTag(locale);
  const sameMonth = weekStart.getMonth() === end.getMonth();
  if (locale === 'de') {
    // German reads day-first: "10.–16. Aug." (same month) / "28. Aug.–3. Sep."
    const startMonth = weekStart.toLocaleDateString(tag, { month: 'short' });
    if (sameMonth) {
      return `${weekStart.getDate()}.–${end.getDate()}. ${startMonth}`;
    }
    const endMonth = end.toLocaleDateString(tag, { month: 'short' });
    return `${weekStart.getDate()}. ${startMonth}–${end.getDate()}. ${endMonth}`;
  }
  if (sameMonth) {
    const month = weekStart.toLocaleDateString(tag, { month: 'short' });
    return `${month} ${weekStart.getDate()}–${end.getDate()}`;
  }
  const startFmt = weekStart.toLocaleDateString(tag, { month: 'short', day: 'numeric' });
  const endFmt = end.toLocaleDateString(tag, { month: 'short', day: 'numeric' });
  return `${startFmt}–${endFmt}`;
}

export function calendarMonthNames(locale: Locale): string[] {
  return Array.from({ length: 12 }, (_, month) =>
    new Date(2024, month, 1).toLocaleDateString(localeTag(locale), { month: 'long' }),
  );
}

/** Short weekday labels (Mon–Sun) for calendar headers. */
export function calendarWeekdayLabels(locale: Locale): string[] {
  const tag = localeTag(locale);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(tag, { weekday: 'short' }).toUpperCase(),
  );
}
