import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useCallback, useMemo, useRef } from 'react';
import { Pressable, Share, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import ViewShot from 'react-native-view-shot';

import type { AppColorsPalette } from '@/constants/app-colors';
import {
  CLASSES_ACCENT,
  CLASSES_ACCENT_GRADIENT_END,
  PRACTICE_ACCENT,
  PRACTICE_ACCENT_GRADIENT_END,
} from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { formatGoalHours, isGoalReached, type GoalCardStats } from '@/utils/goal-progress';

const SHARE_CAPTURE_OPTIONS = {
  format: 'png' as const,
  quality: 1,
  result: 'tmpfile' as const,
};

export type GoalProgressCardVariant = 'classes' | 'practice';

type Props = {
  variant: GoalProgressCardVariant;
  stats: GoalCardStats;
  cycleLabel: string;
  onOpenGoals: () => void;
  style?: ViewStyle;
};

export function GoalProgressCard({ variant, stats, cycleLabel, onOpenGoals, style }: Props) {
  const colors = useAppColors();
  const { t, locale } = useTranslation();
  const cardRef = useRef<ViewShot>(null);
  const reached = isGoalReached(stats);

  // German reads better as a compound noun ("Jahresziel") than the templated
  // "{cycle}-Ziel" ("Jährlich-Ziel"). Applies to the yearly goal in German.
  const goalLabelText =
    locale === 'de' && cycleLabel === t('goals.yearly')
      ? 'Jahresziel'
      : t('goals.goalLabel', { cycle: cycleLabel });

  const accent = variant === 'classes' ? CLASSES_ACCENT : PRACTICE_ACCENT;
  // Accent-colored title text uses a dark-mode-brightened classes accent for contrast.
  const textAccent = variant === 'classes' ? colors.classesAccentText : accent;
  const gradientEnd = variant === 'classes' ? CLASSES_ACCENT_GRADIENT_END : PRACTICE_ACCENT_GRADIENT_END;
  const emoji = variant === 'classes' ? '☝🏽' : '✌🏼';

  const styles = useMemo(() => createStyles(colors, accent), [accent, colors]);

  const goalTargetDisplay =
    variant === 'practice' ? formatGoalHours(stats.progressTarget) : String(stats.progressTarget);

  const progressDetail = useMemo(() => {
    const current =
      variant === 'practice' ? formatGoalHours(stats.progressValue) : String(stats.progressValue);
    const target = goalTargetDisplay;
    const unit = variant === 'classes' ? t('common.classes').toLowerCase() : t('goals.hoursUnit');
    return t('goals.progressDetail', {
      current,
      target,
      unit,
      pct: stats.progressPct,
    });
  }, [goalTargetDisplay, stats.progressPct, stats.progressValue, t, variant]);

  const shareMessage = useMemo(() => {
    const current =
      variant === 'practice' ? formatGoalHours(stats.progressValue) : String(stats.progressValue);
    const target = goalTargetDisplay;
    const unit = variant === 'classes' ? t('common.classes').toLowerCase() : t('goals.hoursUnit');
    return t('goals.shareMessage', { current, target, unit });
  }, [goalTargetDisplay, stats.progressValue, t, variant]);

  const onShare = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      // Wait one frame so Android measures the capture view after any layout shifts.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const uri = await cardRef.current?.capture?.();
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('goals.shareTitle'),
          UTI: 'public.png',
        });
        return;
      }
    } catch {
      // Fall through to text share.
    }

    try {
      await Share.share({ message: shareMessage });
    } catch {
      // User cancelled or share unavailable.
    }
  }, [shareMessage, t]);

  const openGoals = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onOpenGoals();
  }, [onOpenGoals]);

  const cardBody = (
    <>
      <View style={styles.row}>
        <Text style={[styles.cardTitle, { color: textAccent }]}>
          {reached ? t('goals.reachedTitle') : `${emoji} ${goalLabelText}`}
        </Text>
        {reached ? (
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('goals.newGoalA11y')}
              onPress={openGoals}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.actionPressed]}
            >
              <Text style={styles.link}>{t('goals.new')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('goals.shareA11y')}
              onPress={() => void onShare()}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.actionPressed]}
            >
              <Text style={styles.link}>{t('goals.share')}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.link}>{t('goals.edit')}</Text>
        )}
      </View>
      <View style={styles.stats}>
        <View style={styles.statColumn}>
          <Text style={[styles.big, styles.statBig]}>{stats.yearDisplay}</Text>
          <Text style={styles.muted}>{t('common.thisYear')}</Text>
        </View>
        <View style={styles.statColumn}>
          <Text style={[styles.big, styles.statBig]}>{goalTargetDisplay}</Text>
          <Text style={styles.muted}>{t('common.goal')}</Text>
        </View>
      </View>
      <View style={styles.progressBg}>
        {reached ? (
          <LinearGradient
            colors={[accent, gradientEnd]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.progressFill, { width: `${stats.progressPct}%` }]}
          />
        ) : (
          <View style={[styles.progressFillSolid, { width: `${stats.progressPct}%` }]} />
        )}
      </View>
      <Text style={styles.rightMuted}>{reached ? progressDetail : `${stats.progressPct}%`}</Text>
    </>
  );

  return (
    <View style={style}>
      <ViewShot ref={cardRef} options={SHARE_CAPTURE_OPTIONS} style={styles.captureRoot}>
        {reached ? (
          <View collapsable={false} style={styles.card}>
            {cardBody}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('goals.openEditor')}
            onPress={openGoals}
            collapsable={false}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            {cardBody}
          </Pressable>
        )}
      </ViewShot>
    </View>
  );
}

const createStyles = (c: AppColorsPalette, accent: string) =>
  StyleSheet.create({
    captureRoot: {
      marginHorizontal: 16,
      backgroundColor: c.cardBackground,
      borderRadius: 34,
      overflow: 'hidden',
    },
    card: {
      backgroundColor: c.cardBackground,
      padding: 24,
    },
    cardPressed: { opacity: 0.92 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
    actionPressed: { opacity: 0.88 },
    cardTitle: {
      fontFamily: sfPro,
      fontSize: 17,
      fontWeight: weightSemibold,
      color: accent,
      letterSpacing: letterTight,
      flexShrink: 1,
      paddingRight: 12,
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
    progressFill: { height: '100%', borderRadius: 8 },
    progressFillSolid: { height: '100%', backgroundColor: accent, borderRadius: 8 },
    rightMuted: {
      fontFamily: sfPro,
      textAlign: 'right',
      color: c.textSecondary,
      fontWeight: weightSemibold,
      marginTop: 10,
      letterSpacing: letterTight,
    },
  });
