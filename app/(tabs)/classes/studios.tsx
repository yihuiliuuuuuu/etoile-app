import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useClassLog } from '@/contexts/class-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { buildStudioAttendance } from '@/utils/studio-attendance';

const TRACK_HEIGHT = 10;

export default function StudiosAttendedScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useTranslation();
  const { entries } = useClassLog();
  const year = new Date().getFullYear();

  const studios = useMemo(
    () =>
      buildStudioAttendance(entries, year, {
        unknown: t('common.unknown'),
        most: t('common.most'),
      }),
    [entries, year, t],
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Text style={styles.screenTitle}>{t('studios.title')}</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <Text style={styles.sectionTitle}>{t('studios.sectionTitle', { year })}</Text>

        {studios.length === 0 ? (
          <Text style={styles.emptyText}>{t('studios.empty', { year })}</Text>
        ) : (
          <View style={styles.list}>
            {studios.map((studio) => (
              <View key={studio.name} style={styles.row}>
                <View style={styles.rowHeader}>
                  <Text style={styles.studioName}>{studio.displayName}</Text>
                  <Text style={styles.studioCount}>{studio.count}</Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${studio.widthPct}%`,
                        backgroundColor: studio.color,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.screenBackground,
  },
  scroll: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.headerCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: {
    fontFamily: sfPro,
    fontSize: 28,
    color: c.headerButtonText,
    fontWeight: weightSemibold,
    marginTop: -2,
    includeFontPadding: false,
  },
  topBarSpacer: {
    width: 44,
  },
  screenTitle: {
    fontFamily: sfPro,
    fontSize: 18,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  sectionTitle: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginBottom: 28,
  },
  emptyText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
  },
  list: {
    gap: 22,
  },
  row: {
    gap: 10,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  studioName: {
    flex: 1,
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginRight: 12,
  },
  studioCount: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: c.progressTrack,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: TRACK_HEIGHT / 2,
    minWidth: 4,
  },
  pressed: {
    opacity: 0.88,
  },
});
