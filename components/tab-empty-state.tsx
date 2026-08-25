import { CLASSES_ACCENT, PRACTICE_ACCENT } from '@/constants/tab-colors';
import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

type TabEmptyVariant = 'classes' | 'practice';

const EMOJI: Record<TabEmptyVariant, string> = {
  classes: '💃',
  practice: '🦾',
};

type TabEmptyStateProps = {
  variant: TabEmptyVariant;
  onStartDance: () => void;
  style?: StyleProp<ViewStyle>;
};

export function TabEmptyState({ variant, onStartDance, style }: TabEmptyStateProps) {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useTranslation();
  const accent = variant === 'classes' ? CLASSES_ACCENT : PRACTICE_ACCENT;
  const textAccent = variant === 'classes' ? colors.classesAccentText : accent;
  const title = variant === 'classes' ? t('empty.classesTitle') : t('empty.practiceTitle');
  const body = variant === 'classes' ? t('empty.classesSubtitle') : t('empty.practiceSubtitle');
  const cta = variant === 'classes' ? t('empty.classesCta') : t('empty.practiceCta');

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.emoji}>{EMOJI[variant]}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cta}
        onPress={onStartDance}
        style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
      >
        <Text style={[styles.ctaLabel, { color: textAccent }]}>{cta}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  card: {
    backgroundColor: c.cardBackground,
    borderRadius: 34,
    marginHorizontal: 16,
    marginTop: 22,
    paddingHorizontal: 28,
    paddingTop: 36,
    paddingBottom: 32,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 44,
    marginBottom: 16,
  },
  title: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.textStat,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  cta: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  ctaPressed: {
    opacity: 0.65,
  },
  ctaLabel: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
});
