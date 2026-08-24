import { SwipeableLogRow } from '@/components/swipeable-log-row';
import type { AppColorsPalette } from '@/constants/app-colors';
import { CLASSES_ACCENT, CLASSES_ACCENT_SOFT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import type { ClassLogEntry } from '@/contexts/class-log-context';
import { useClassLog } from '@/contexts/class-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import type { Locale } from '@/lib/i18n';
import { formatMonthLong, formatShortDate } from '@/utils/locale-format';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function isClassUpcoming(dateTimeISO: string) {
  const classDay = startOfDay(new Date(dateTimeISO));
  const today = startOfDay(new Date());
  return classDay.getTime() > today.getTime();
}

type MonthGroup = {
  key: string;
  label: string;
  entries: ClassLogEntry[];
  order: number;
};

function buildMonthGroups(entries: ClassLogEntry[], locale: Locale): MonthGroup[] {
  const map = new Map<string, { label: string; entries: ClassLogEntry[] }>();
  for (const e of entries) {
    const d = new Date(e.dateTimeISO);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const label = formatMonthLong(d, locale);
    if (!map.has(key)) {
      map.set(key, { label, entries: [] });
    }
    map.get(key)!.entries.push(e);
  }
  for (const g of map.values()) {
    g.entries.sort((a, b) => {
      const ta = new Date(a.dateTimeISO).getTime();
      const tb = new Date(b.dateTimeISO).getTime();
      if (tb !== ta) return tb - ta;
      return b.updatedAtISO.localeCompare(a.updatedAtISO);
    });
  }
  return [...map.entries()]
    .map(([key, v]) => ({
      key,
      label: v.label,
      entries: v.entries,
      order: Math.max(...v.entries.map((e) => new Date(e.dateTimeISO).getTime())),
    }))
    .sort((a, b) => b.order - a.order);
}

function ClassLogCard({
  entry,
  styles,
  locale,
  onEdit,
  onDelete,
  editLabel,
  deleteTitle,
  deleteConfirmLabel,
  classLabel,
  upcomingLabel,
}: {
  entry: ClassLogEntry;
  styles: ReturnType<typeof createStyles>;
  locale: Locale;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  editLabel: string;
  deleteTitle: string;
  deleteConfirmLabel: string;
  classLabel: string;
  upcomingLabel: string;
}) {
  const upcoming = isClassUpcoming(entry.dateTimeISO);

  return (
    <SwipeableLogRow
      editLabel={editLabel}
      onEdit={() => onEdit(entry.id)}
      onDelete={() => onDelete(entry.id)}
      deleteTitle={deleteTitle}
      deleteConfirmLabel={deleteConfirmLabel}
    >
      <View style={styles.logCard}>
        <Image
          source={require('@/assets/class-hero.png')}
          style={styles.logAvatar}
          contentFit="cover"
          accessibilityLabel={classLabel}
        />
        <View style={styles.logBody}>
          <View style={styles.dateRow}>
            <Text style={styles.logDate}>{formatShortDate(new Date(entry.dateTimeISO), locale)}</Text>
            {upcoming ? (
              <View style={styles.upcomingBadge}>
                <Text style={styles.upcomingText}>{upcomingLabel}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.logSchool}>📍 {entry.school}</Text>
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

export function ClassLogSection() {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t, locale } = useTranslation();
  const { entries, loaded, openEdit, deleteEntry } = useClassLog();
  const groups = useMemo(() => buildMonthGroups(entries, locale), [entries, locale]);

  if (!loaded || entries.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      {groups.map((g) => (
        <View key={g.key} style={styles.monthBlock}>
          <Text style={styles.monthHeader}>{g.label}</Text>
          {g.entries.map((entry) => (
            <ClassLogCard
              key={entry.id}
              entry={entry}
              styles={styles}
              locale={locale}
              onEdit={openEdit}
              onDelete={(id) => void deleteEntry(id)}
              editLabel={t('classLog.edit')}
              deleteTitle={t('classLog.deleteTitle')}
              deleteConfirmLabel={t('common.delete')}
              classLabel={t('common.class')}
              upcomingLabel={t('common.upcoming')}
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
  monthBlock: {
    marginBottom: 20,
  },
  monthHeader: {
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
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
  upcomingBadge: {
    backgroundColor: CLASSES_ACCENT_SOFT,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  upcomingText: {
    fontFamily: sfPro,
    fontSize: 12,
    fontWeight: weightSemibold,
    color: CLASSES_ACCENT,
    letterSpacing: letterTight,
  },
  logSchool: {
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
