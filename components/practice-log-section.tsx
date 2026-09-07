import { SwipeableLogRow } from '@/components/swipeable-log-row';
import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import type { PracticeLogEntry } from '@/contexts/practice-log-context';
import { usePracticeLog } from '@/contexts/practice-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import type { Locale } from '@/lib/i18n';
import type { TranslationParams } from '@/lib/i18n';
import { formatMonthWeekLabel, formatShortDate } from '@/utils/locale-format';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

function weekGroupKey(d: Date) {
  const day = d.getDate();
  const week = Math.ceil(day / 7);
  return `${d.getFullYear()}-${d.getMonth()}-${week}`;
}

function weekGroupLabel(
  d: Date,
  locale: Locale,
  t: (key: string, params?: TranslationParams) => string,
) {
  const { month, week } = formatMonthWeekLabel(d, locale);
  return t('practiceTab.weekLabel', { month, week });
}

function formatDuration(mins: number, locale: Locale) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (locale === 'de') {
    if (h > 0 && m > 0) return `${h} Std. ${m} Min.`;
    if (h > 0) return `${h} Std.`;
    return `${m} Min.`;
  }
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

type WeekGroup = {
  key: string;
  label: string;
  entries: PracticeLogEntry[];
  order: number;
};

function buildWeekGroups(
  entries: PracticeLogEntry[],
  locale: Locale,
  t: (key: string, params?: TranslationParams) => string,
): WeekGroup[] {
  const map = new Map<string, { label: string; entries: PracticeLogEntry[] }>();
  for (const e of entries) {
    const d = new Date(e.dateISO);
    const key = weekGroupKey(d);
    const label = weekGroupLabel(d, locale, t);
    if (!map.has(key)) {
      map.set(key, { label, entries: [] });
    }
    map.get(key)!.entries.push(e);
  }
  for (const g of map.values()) {
    g.entries.sort((a, b) => {
      const da = new Date(a.dateISO).getTime();
      const db = new Date(b.dateISO).getTime();
      if (db !== da) return db - da;
      return b.createdAtISO.localeCompare(a.createdAtISO);
    });
  }
  const groups: WeekGroup[] = [...map.entries()].map(([key, v]) => ({
    key,
    label: v.label,
    entries: v.entries,
    order: Math.max(...v.entries.map((e) => new Date(e.dateISO).getTime())),
  }));
  groups.sort((a, b) => b.order - a.order);
  return groups;
}

function LogCard({
  entry,
  styles,
  locale,
  onEdit,
  onDelete,
  editLabel,
  practiceLabel,
  fromClassLabel,
}: {
  entry: PracticeLogEntry;
  styles: ReturnType<typeof createStyles>;
  locale: Locale;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  editLabel: string;
  practiceLabel: string;
  fromClassLabel: string;
}) {
  return (
    <SwipeableLogRow
      editLabel={editLabel}
      onEdit={() => onEdit(entry.id)}
      onDelete={() => onDelete(entry.id)}
    >
      <View style={styles.logCard}>
        <Image
          source={require('@/assets/practice-hero-icon.png')}
          style={styles.logAvatar}
          contentFit="cover"
          accessibilityLabel={practiceLabel}
        />
        <View style={styles.logBody}>
          <View style={styles.logDateRow}>
            <Text style={styles.logDate}>{formatShortDate(new Date(entry.dateISO), locale)}</Text>
            {entry.fromClass ? (
              <View style={styles.classTag}>
                <Text style={styles.classTagText}>{fromClassLabel}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.logDuration}>{formatDuration(entry.durationMinutes, locale)}</Text>
          {entry.techniques.length > 0 ? (
            <View style={styles.chipRow}>
              {entry.techniques.map((tech) => (
                <View key={tech} style={styles.logChip}>
                  <Text style={styles.logChipText}>{tech}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </SwipeableLogRow>
  );
}

export function PracticeLogSection() {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t, locale } = useTranslation();
  const { entries, loaded, openEdit, deleteEntry } = usePracticeLog();

  const groups = useMemo(() => buildWeekGroups(entries, locale, t), [entries, locale, t]);

  if (!loaded || entries.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      {groups.map((g) => (
        <View key={g.key} style={styles.weekBlock}>
          <Text style={styles.weekHeader}>{g.label}</Text>
          {g.entries.map((entry) => (
            <LogCard
              key={entry.id}
              entry={entry}
              styles={styles}
              locale={locale}
              onEdit={openEdit}
              onDelete={(id) => void deleteEntry(id)}
              editLabel={t('practiceLog.edit')}
              practiceLabel={t('common.practice')}
              fromClassLabel={t('common.fromClass')}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  section: {
    marginHorizontal: 16,
    marginTop: 36,
    marginBottom: 8,
  },
  weekBlock: {
    marginBottom: 20,
  },
  weekHeader: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.sectionHeader,
    letterSpacing: letterTight,
    marginBottom: 10,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: c.logCardBackground,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
    shadowColor: c.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  logAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.avatarPlaceholder,
  },
  logBody: {
    flex: 1,
    minWidth: 0,
  },
  logDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  logDate: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  classTag: {
    backgroundColor: '#ffd9d4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  classTagText: {
    fontFamily: sfPro,
    fontSize: 13,
    fontWeight: weightSemibold,
    color: '#e8503a',
    letterSpacing: letterTight,
  },
  logDuration: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  logChip: {
    backgroundColor: c.chipBackground,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  logChipText: {
    fontFamily: sfPro,
    fontSize: 12,
    fontWeight: weightSemibold,
    color: c.chipText,
    letterSpacing: letterTight,
  },
});
