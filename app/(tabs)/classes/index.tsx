import { ClassLogSection, isClassUpcoming } from '@/components/class-log-section';
import { CloudBackupBanner } from '@/components/cloud-backup-banner';
import { GoalProgressCard } from '@/components/goal-progress-card';
import { NextClassActionsSheet } from '@/components/next-class-actions-sheet';
import { ProfileAvatar, profileAvatarBaseStyle } from '@/components/profile-avatar';
import { GoalsBottomSheet } from '@/components/goals-bottom-sheet';
import { TabEmptyState } from '@/components/tab-empty-state';
import { SwipeBetweenTabShell } from '@/components/swipe-between-tab-shell';
import { CLASSES_ACCENT } from '@/constants/tab-colors';
import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useAppColors } from '@/hooks/use-app-colors';
import { cycleLabelFromLocale, useTranslation } from '@/contexts/locale-context';
import { useGoals } from '@/contexts/goals-context';
import { useAuth } from '@/contexts/auth-context';
import { useClassLog } from '@/contexts/class-log-context';
import { buildLastFourMonthBars } from '@/utils/class-month-activity';
import { getClassGoalCardStats } from '@/utils/goal-progress';
import { buildStudioAttendance } from '@/utils/studio-attendance';
import { formatShortDate, formatTime24 } from '@/utils/locale-format';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useDevReset } from '@/hooks/use-dev-reset';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useTabCloudRefresh } from '@/hooks/use-tab-cloud-refresh';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function ClassesScreen() {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [nextClassActionsOpen, setNextClassActionsOpen] = useState(false);
  const { classGoals } = useGoals();
  const { onAvatarPress, avatarUri, avatarRevision } = useAuth();
  const { onLongPressTitle } = useDevReset();
  const cloudRefresh = useTabCloudRefresh();
  const { entries: classEntries, loaded } = useClassLog();
  const isEmpty = loaded && classEntries.length === 0;
  const startDance = () => router.push({ pathname: '/dance', params: { variant: 'classes' } });
  const classGoalStats = useMemo(
    () =>
      getClassGoalCardStats(
        classEntries,
        classGoals.cycle,
        classGoals.targetClasses,
      ),
    [classEntries, classGoals.cycle, classGoals.targetClasses],
  );

  const nextClass = useMemo(() => {
    const upcoming = classEntries
      .filter((e) => isClassUpcoming(e.dateTimeISO))
      .sort((a, b) => new Date(a.dateTimeISO).getTime() - new Date(b.dateTimeISO).getTime());
    return upcoming[0] ?? null;
  }, [classEntries]);

  const monthlyBars = useMemo(() => buildLastFourMonthBars(classEntries), [classEntries]);
  const currentMonthClassCount = monthlyBars[monthlyBars.length - 1]?.count ?? 0;
  const studioYear = new Date().getFullYear();
  const studioSegments = useMemo(
    () =>
      buildStudioAttendance(classEntries, studioYear, {
        unknown: t('common.unknown'),
        most: t('common.most'),
      }),
    [classEntries, studioYear, t],
  );

  const openNextClassActions = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNextClassActionsOpen(true);
  }, []);

  const addNextClassToCalendar = useCallback(() => {
    setNextClassActionsOpen(false);
    if (!nextClass) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const start = new Date(nextClass.dateTimeISO);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    const toGCal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const params = [
      'action=TEMPLATE',
      `text=${encodeURIComponent(t('classesTab.calendarTitle', { school: nextClass.school }))}`,
      `dates=${toGCal(start)}/${toGCal(end)}`,
      `location=${encodeURIComponent(nextClass.school)}`,
      `details=${encodeURIComponent(nextClass.techniques.join(', '))}`,
    ].join('&');
    void Linking.openURL(`https://calendar.google.com/calendar/render?${params}`);
  }, [nextClass, t]);

  const openNextClassMap = useCallback(() => {
    setNextClassActionsOpen(false);
    if (!nextClass) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const query = encodeURIComponent(nextClass.school);
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  }, [nextClass]);

  return (
    <SwipeBetweenTabShell active="classes">
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          cloudRefresh.onRefresh ? (
            <RefreshControl
              refreshing={cloudRefresh.refreshing}
              onRefresh={cloudRefresh.onRefresh}
              tintColor={CLASSES_ACCENT}
            />
          ) : undefined
        }
      >
        <View style={styles.hero}>
          <View style={styles.heroBackdrop} />
          <Image
            source={require('@/assets/hero-studio.png')}
            style={styles.heroImage}
            contentFit="cover"
            contentPosition="top"
          />
          <View style={styles.heroDim} pointerEvents="none" />
          <LinearGradient
            pointerEvents="none"
            style={styles.heroGradient}
            colors={['rgba(0, 0, 0, 0)', colors.heroGradientMid, colors.screenBackground]}
            locations={[0, 0.48, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <View style={styles.heroHeader}>
            <Pressable onLongPress={onLongPressTitle} delayLongPress={800}>
              <Text style={styles.title}>{t('tabs.classes')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.profile')}
              onPress={() => onAvatarPress('classes')}
              style={({ pressed }) => [pressed && styles.avatarPressed]}
            >
              <ProfileAvatar
                uri={avatarUri}
                revision={avatarRevision}
                size={58}
                style={[profileAvatarBaseStyle.base, styles.avatar]}
              />
            </Pressable>
          </View>
        </View>

        <CloudBackupBanner />

        {isEmpty ? (
          <TabEmptyState variant="classes" onStartDance={startDance} style={styles.cardFirst} />
        ) : (
          <>
            <GoalProgressCard
              variant="classes"
              stats={classGoalStats}
              cycleLabel={cycleLabelFromLocale(locale, classGoals.cycle)}
              onOpenGoals={() => setGoalsOpen(true)}
              style={styles.cardFirst}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('classesTab.monthlyA11y')}
              onPress={() => router.push('/classes/monthly')}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{t('classesTab.monthlyCard')}</Text>
                <Text style={styles.link}>{t('common.view')}</Text>
              </View>
              <View style={styles.activityRow}>
                <View style={styles.activityCount}>
                  <Text style={[styles.big, styles.activityStatNumber]}>{currentMonthClassCount}</Text>
                  <Text style={styles.activityStatLabel}>
                    {currentMonthClassCount === 1 ? t('common.class') : t('common.classes')}
                  </Text>
                </View>
                <View style={styles.bars}>
                  {monthlyBars.map((m) => (
                    <View
                      key={m.key}
                      style={[
                        styles.bar,
                        { height: m.barHeight },
                        m.isCurrent ? styles.barCurrent : styles.barPast,
                      ]}
                    />
                  ))}
                </View>
              </View>
            </Pressable>

            {nextClass ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('classesTab.nextClassA11y')}
                onPress={openNextClassActions}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              >
                <Text style={styles.cardTitle}>{t('classesTab.nextClass')}</Text>
                <Text style={styles.time}>
                  {formatTime24(new Date(nextClass.dateTimeISO), locale)}{' '}
                  <Text style={styles.light}>
                    {formatShortDate(new Date(nextClass.dateTimeISO), locale)}
                  </Text>
                </Text>
                <Text style={styles.subtle}>📍 {nextClass.school}</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('classesTab.studiosA11y')}
              onPress={() => router.push('/classes/studios')}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{t('classesTab.studios')}</Text>
                <Text style={styles.link}>{t('common.view')}</Text>
              </View>
              {studioSegments.length > 0 ? (
                <>
                  <View style={styles.studioBar}>
                    {studioSegments.map((s) => (
                      <View
                        key={s.name}
                        style={[styles.segment, { flex: s.flex, backgroundColor: s.color }]}
                      />
                    ))}
                  </View>
                  <View style={styles.legend}>
                    {studioSegments.map((s) => (
                      <View key={s.name} style={styles.legendItem}>
                        <Text style={[styles.legendDot, { color: s.color }]}>●</Text>
                        <Text style={styles.legendLabel}>{s.displayName}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.studioEmpty}>{t('classesTab.studiosEmpty')}</Text>
              )}
            </Pressable>

            <ClassLogSection />
          </>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
      <GoalsBottomSheet
        visible={goalsOpen}
        variant="classes"
        onClose={() => setGoalsOpen(false)}
      />
      <NextClassActionsSheet
        visible={nextClassActionsOpen}
        onClose={() => setNextClassActionsOpen(false)}
        onAddToCalendar={addNextClassToCalendar}
        onOpenMap={openNextClassMap}
      />
    </View>
    </SwipeBetweenTabShell>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.screenBackground },
  hero: {
    height: 278,
    paddingTop: 88,
    paddingHorizontal: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.screenBackground,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  heroDim: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
  heroGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
    zIndex: 2,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    zIndex: 3,
  },
  title: {
    flexShrink: 1,
    textAlign: 'left',
    fontSize: 46,
    fontFamily: 'AbrilFatface_400Regular',
    color: '#ffffff',
    letterSpacing: letterTight,
    includeFontPadding: false,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: 'hidden',
    backgroundColor: c.avatarPlaceholder,
  },
  avatarPressed: {
    opacity: 0.88,
  },
  card: { backgroundColor: c.cardBackground, borderRadius: 34, marginHorizontal: 16, marginTop: 22, padding: 24 },
  cardFirst: { marginTop: -52, zIndex: 2 },
  cardPressed: { opacity: 0.92 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.classesAccentText,
    letterSpacing: letterTight,
  },
  link: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textLink,
    letterSpacing: letterTight,
  },
  stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 36, marginBottom: 28 },
  statColumn: { alignItems: 'center' },
  statBig: { textAlign: 'center' },
  big: {
    fontFamily: sfPro,
    fontSize: 48,
    fontWeight: weightSemibold,
    color: c.textStat,
    letterSpacing: letterTight,
  },
  muted: {
    fontFamily: sfPro,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
  },
  progressBg: { height: 16, borderRadius: 8, backgroundColor: c.progressTrack, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: CLASSES_ACCENT, borderRadius: 8 },
  rightMuted: {
    fontFamily: sfPro,
    textAlign: 'right',
    color: c.textSecondary,
    fontWeight: weightSemibold,
    marginTop: 10,
    letterSpacing: letterTight,
  },
  time: {
    fontFamily: sfPro,
    fontSize: 32,
    fontWeight: weightSemibold,
    marginTop: 28,
    letterSpacing: letterTight,
    color: c.textStat,
  },
  light: { fontFamily: sfPro, color: c.textSecondary, fontWeight: weightSemibold, letterSpacing: letterTight },
  subtle: {
    fontFamily: sfPro,
    color: c.textSecondary,
    fontSize: 16,
    fontWeight: weightSemibold,
    marginTop: 12,
    letterSpacing: letterTight,
  },
  activityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 34 },
  activityCount: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  activityStatNumber: {
    includeFontPadding: false,
    textAlign: 'center',
    lineHeight: 48,
  },
  activityStatLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
    textAlign: 'center',
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bar: { width: 14, borderRadius: 7 },
  barPast: { backgroundColor: c.barPast },
  barCurrent: { backgroundColor: CLASSES_ACCENT },
  studioBar: { height: 24, borderRadius: 6, backgroundColor: c.barTrack, flexDirection: 'row', overflow: 'hidden', marginTop: 24, marginBottom: 14 },
  segment: { height: '100%' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    columnGap: 16,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendLabel: {
    fontFamily: sfPro,
    fontSize: 12,
    color: c.legendText,
    fontWeight: weightSemibold,
    letterSpacing: -0.35,
  },
  legendDot: {
    fontSize: 12,
    fontWeight: weightSemibold,
  },
  studioEmpty: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
    marginTop: 24,
  },
});