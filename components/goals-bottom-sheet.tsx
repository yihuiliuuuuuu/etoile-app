import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheetScaffold } from '@/components/bottom-sheet-scaffold';
import { useBottomSheetAnimation } from '@/hooks/use-bottom-sheet-animation';
import type { AppColorsPalette } from '@/constants/app-colors';
import { CLASSES_ACCENT, CLASSES_ACCENT_SOFT, PRACTICE_ACCENT, PRACTICE_ACCENT_SOFT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useAppColors } from '@/hooks/use-app-colors';
import {
  GOAL_CYCLES,
  useGoals,
  type ClassGoals,
  type GoalCycle,
  type PracticeGoals,
} from '@/contexts/goals-context';
import { cycleLabelFromLocale, useTranslation } from '@/contexts/locale-context';

const CLASS_TARGET_PRESETS = [30, 40, 80, 100] as const;
const PRACTICE_TARGET_PRESETS = [100, 200, 300, 400] as const;

export type GoalsSheetVariant = 'practice' | 'classes';

function parseTargetNumber(text: string): number | null {
  const t = text.trim().replace(/h$/i, '');
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  return null;
}

type Props = {
  visible: boolean;
  variant: GoalsSheetVariant;
  onClose: () => void;
};

export function GoalsBottomSheet({ visible, variant, onClose }: Props) {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { translateY, closeAnimated, openAnimated, resetInstant, backdropAnimStyle, screenHeight } =
    useBottomSheetAnimation(onClose);
  const { practiceGoals, classGoals, setPracticeGoals, setClassGoals } = useGoals();
  const { t, locale } = useTranslation();

  const accent = variant === 'practice' ? PRACTICE_ACCENT : CLASSES_ACCENT;
  const accentSoft = variant === 'practice' ? PRACTICE_ACCENT_SOFT : CLASSES_ACCENT_SOFT;
  const targetLabel =
    variant === 'practice' ? t('goals.practiceTarget') : t('goals.classTarget');
  const presets =
    variant === 'practice' ? PRACTICE_TARGET_PRESETS : CLASS_TARGET_PRESETS;

  const [goalCycle, setGoalCycle] = useState<GoalCycle>('yearly');
  const [cycleMenuOpen, setCycleMenuOpen] = useState(false);
  const [targetText, setTargetText] = useState('');
  const [targetPreset, setTargetPreset] = useState<number | null>(null);

  const dismiss = useCallback(() => {
    Keyboard.dismiss();
    setCycleMenuOpen(false);
    closeAnimated();
  }, [closeAnimated]);

  // Animate open/close on visibility only — saving goals must not re-trigger this.
  useEffect(() => {
    if (!visible) {
      resetInstant();
      return;
    }
    openAnimated();
  }, [visible, openAnimated, resetInstant]);

  // Seed the form from the saved goal whenever the sheet opens.
  useEffect(() => {
    if (!visible) return;

    const saved = variant === 'practice' ? practiceGoals : classGoals;
    const targetValue =
      variant === 'practice'
        ? (saved as PracticeGoals).targetHours
        : (saved as ClassGoals).targetClasses;

    setGoalCycle(saved.cycle);
    setCycleMenuOpen(false);
    setTargetText(String(targetValue));
    const matchesPreset = (presets as readonly number[]).includes(targetValue);
    setTargetPreset(matchesPreset ? targetValue : null);
  }, [visible, variant, practiceGoals, classGoals, presets]);

  const dismissCycleMenu = useCallback(() => {
    setCycleMenuOpen(false);
  }, []);

  const onConfirm = useCallback(() => {
    const parsed = targetPreset ?? parseTargetNumber(targetText);
    const target = parsed !== null && parsed > 0 ? parsed : null;

    if (target !== null) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (variant === 'practice') {
        setPracticeGoals({ cycle: goalCycle, targetHours: target });
      } else {
        setClassGoals({ cycle: goalCycle, targetClasses: target });
      }
    }
    dismiss();
  }, [
    dismiss,
    goalCycle,
    setClassGoals,
    setPracticeGoals,
    targetPreset,
    targetText,
    variant,
  ]);

  const toggleCycleMenu = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCycleMenuOpen((open) => {
      if (!open) Keyboard.dismiss();
      return !open;
    });
  }, []);

  const selectGoalCycle = useCallback((c: GoalCycle) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGoalCycle(c);
    setCycleMenuOpen(false);
  }, []);

  const onBackdropPress = useCallback(() => {
    if (cycleMenuOpen) {
      dismissCycleMenu();
    } else {
      dismiss();
    }
  }, [cycleMenuOpen, dismiss, dismissCycleMenu]);

  const onHardwareBack = useCallback(() => {
    if (cycleMenuOpen) {
      dismissCycleMenu();
      return;
    }
    dismiss();
  }, [cycleMenuOpen, dismiss, dismissCycleMenu]);

  const onTargetTextChange = useCallback(
    (text: string) => {
      setTargetText(text);
      const parsed = parseTargetNumber(text);
      const matchesPreset = parsed !== null && (presets as readonly number[]).includes(parsed);
      setTargetPreset(matchesPreset ? parsed : null);
    },
    [presets],
  );

  const selectTargetPreset = useCallback(
    (value: number) => {
      dismissCycleMenu();
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTargetText(String(value));
      setTargetPreset(value);
    },
    [dismissCycleMenu],
  );

  return (
    <BottomSheetScaffold
      visible={visible}
      translateY={translateY}
      backdropAnimStyle={backdropAnimStyle}
      screenHeight={screenHeight}
      onClose={dismiss}
      onConfirm={onConfirm}
      confirmAccent={accent}
      confirmLabel={t('goals.save')}
      onBackdropPress={onBackdropPress}
      onHardwareBack={onHardwareBack}
      onScrollBeginDrag={dismissCycleMenu}
    >
          <View style={styles.heroBlock}>
            <Image
              source={require('@/assets/goals-hero.png')}
              style={styles.heroAvatar}
              contentFit="cover"
              accessibilityLabel={t('goals.title')}
            />
            <Text style={styles.heroTitle}>{t('goals.title')}</Text>
          </View>

            <View style={styles.fieldCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('goals.cycleA11y')}
                accessibilityState={{ expanded: cycleMenuOpen }}
                onPress={toggleCycleMenu}
                style={({ pressed }) => [styles.fieldRowPressable, pressed && styles.pressed]}
              >
                <View style={styles.fieldRow}>
                  <Text style={styles.fieldLabel}>{t('goals.cycle')}</Text>
                  <View style={[styles.valuePill, { backgroundColor: accentSoft }]}>
                    <Text style={[styles.valuePillText, { color: accent }]}>
                      {cycleLabelFromLocale(locale, goalCycle)}
                    </Text>
                  </View>
                </View>
              </Pressable>
              {cycleMenuOpen ? (
                <View style={styles.cycleDropdown} accessibilityRole="menu">
                  {GOAL_CYCLES.map((c, i) => {
                    const selected = goalCycle === c;
                    const last = i === GOAL_CYCLES.length - 1;
                    return (
                      <Pressable
                        key={c}
                        accessibilityRole="menuitem"
                        accessibilityState={{ selected }}
                        onPress={() => selectGoalCycle(c)}
                        style={({ pressed }) => [
                          styles.cycleOption,
                          last && styles.cycleOptionLast,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.cycleOptionLabel,
                            selected && { color: accent },
                          ]}
                        >
                          {cycleLabelFromLocale(locale, c)}
                        </Text>
                        {selected ? (
                          <Text style={[styles.cycleCheck, { color: accent }]}>✓</Text>
                        ) : (
                          <View style={styles.cycleCheckSpacer} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            <View style={styles.targetCard}>
              <Text style={styles.targetCardLabel}>{targetLabel}</Text>
              <TextInput
                style={styles.targetInput}
                placeholder={variant === 'practice' ? t('goals.hoursPlaceholder') : t('goals.classesPlaceholder')}
                placeholderTextColor={colors.placeholder}
                value={targetText}
                onChangeText={onTargetTextChange}
                onFocus={dismissCycleMenu}
                keyboardType="number-pad"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View style={styles.targetQuickRow}>
                {presets.map((n) => {
                  const activeTarget = targetPreset ?? parseTargetNumber(targetText);
                  const on = activeTarget === n;
                  return (
                    <Pressable
                      key={n}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => selectTargetPreset(n)}
                      style={({ pressed }) => [
                        styles.targetQuick,
                        on ? { backgroundColor: accent } : styles.targetQuickOff,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.targetQuickLabel, on && styles.targetQuickLabelOn]}>
                        {n}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
    </BottomSheetScaffold>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  heroBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },
  heroAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: c.avatarPlaceholder,
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  fieldCard: {
    backgroundColor: c.cardBackground,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 4,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  fieldRowPressable: {
    borderRadius: 12,
  },
  fieldLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  valuePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    maxWidth: '58%',
  },
  valuePillText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
  cycleDropdown: {
    marginTop: 4,
    marginBottom: 10,
    borderRadius: 16,
    backgroundColor: c.cardBackground,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    overflow: 'hidden',
    shadowColor: c.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  cycleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.borderSubtle,
  },
  cycleOptionLast: {
    borderBottomWidth: 0,
  },
  cycleOptionLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  cycleCheck: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    includeFontPadding: false,
  },
  cycleCheckSpacer: {
    width: 18,
  },
  targetCard: {
    backgroundColor: c.cardBackground,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    marginBottom: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  targetCardLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginBottom: 4,
  },
  targetInput: {
    fontFamily: sfPro,
    fontSize: 28,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    paddingVertical: 8,
    marginBottom: 14,
  },
  targetQuickRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  targetQuick: {
    minWidth: 56,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 22,
  },
  targetQuickOff: {
    backgroundColor: c.progressTrack,
  },
  targetQuickLabel: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  targetQuickLabelOn: {
    color: '#fff',
  },
  pressed: {
    opacity: 0.88,
  },
});
