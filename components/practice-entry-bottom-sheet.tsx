import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type Animated from 'react-native-reanimated';

import { BottomSheetScaffold } from '@/components/bottom-sheet-scaffold';
import { InlineMonthCalendar } from '@/components/inline-month-calendar';
import { NoteField } from '@/components/note-field';
import { useBottomSheetAnimation } from '@/hooks/use-bottom-sheet-animation';
import type { AppColorsPalette } from '@/constants/app-colors';
import { PRACTICE_TECHNIQUE_KEYS } from '@/constants/technique-keys';
import { PRACTICE_ACCENT, PRACTICE_ACCENT_SOFT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import type { PracticeLogEntry } from '@/contexts/practice-log-context';
import { useAuth } from '@/contexts/auth-context';
import { usePracticeLog } from '@/contexts/practice-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import type { Locale } from '@/lib/i18n';
import { formatSheetDate } from '@/utils/locale-format';

const ACCENT = PRACTICE_ACCENT;
const ACCENT_PILL_BG = PRACTICE_ACCENT_SOFT;

const DURATION_PRESETS = [30, 60, 90, 120] as const;

function parseDurationMinutes(text: string): number | null {
  // Accepts a bare number and both the English ("30m") and German ("30 Min.")
  // display forms so the field round-trips in either locale.
  const t = text.trim().toLowerCase().replace(/\s+/g, '').replace(/\.$/, '');
  const m = t.match(/^(\d+)(m|min)?$/);
  if (m) return parseInt(m[1], 10);
  return null;
}

function formatDurationValue(mins: number, locale: Locale): string {
  return locale === 'de' ? `${mins} Min.` : `${mins}m`;
}

function toStartOfDayISO(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
}

function todayAtStartOfDay() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

type Props = {
  visible: boolean;
  editingEntry: PracticeLogEntry | null;
  onClose: () => void;
};

export function PracticeEntryBottomSheet({ visible, editingEntry, onClose }: Props) {
  const colors = useAppColors();
  const { t, locale } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { addEntry, updateEntry } = usePracticeLog();
  const { notifyEntryCreated, isSignedIn } = useAuth();
  const { translateY, closeAnimated, openAnimated, resetInstant, backdropAnimStyle, screenHeight } =
    useBottomSheetAnimation(onClose);
  const [selectedTech, setSelectedTech] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayAtStartOfDay);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calViewYear, setCalViewYear] = useState(() => new Date().getFullYear());
  const [calViewMonth, setCalViewMonth] = useState(() => new Date().getMonth());
  const [durationText, setDurationText] = useState('');
  const [durationPreset, setDurationPreset] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');
  const scrollRef = useRef<Animated.ScrollView>(null);

  const dismiss = useCallback(() => {
    Keyboard.dismiss();
    closeAnimated();
  }, [closeAnimated]);

  useEffect(() => {
    if (!visible) {
      resetInstant();
      return;
    }
    const initial = editingEntry ? new Date(editingEntry.dateISO) : todayAtStartOfDay();
    setSelectedTech(editingEntry ? [...editingEntry.techniques] : []);
    const mins = editingEntry?.durationMinutes ?? null;
    if (mins !== null) {
      const matchesPreset = DURATION_PRESETS.includes(mins as (typeof DURATION_PRESETS)[number]);
      setDurationText(formatDurationValue(mins, locale));
      setDurationPreset(matchesPreset ? mins : null);
    } else {
      setDurationText('');
      setDurationPreset(null);
    }
    setNoteText(editingEntry?.notes ?? '');
    setSelectedDate(initial);
    setCalViewYear(initial.getFullYear());
    setCalViewMonth(initial.getMonth());
    setCalendarOpen(false);
    openAnimated();
  }, [visible, editingEntry, openAnimated, resetInstant, locale]);

  const onConfirm = useCallback(() => {
    const minutes = durationPreset ?? parseDurationMinutes(durationText);
    if (minutes !== null && minutes > 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const payload = {
        dateISO: toStartOfDayISO(selectedDate),
        durationMinutes: minutes,
        techniques: [...selectedTech],
        notes: noteText.trim(),
      };
      const isCreate = !editingEntry;
      if (editingEntry) {
        void updateEntry(editingEntry.id, payload);
      } else {
        void addEntry(payload);
      }
      dismiss();
      if (isCreate && !isSignedIn) {
        notifyEntryCreated('practice', true);
      }
      return;
    }
    dismiss();
  }, [
    addEntry,
    dismiss,
    durationPreset,
    durationText,
    editingEntry,
    isSignedIn,
    noteText,
    notifyEntryCreated,
    selectedDate,
    selectedTech,
    updateEntry,
  ]);

  const dismissCalendar = useCallback(() => {
    setCalendarOpen(false);
  }, []);

  const onNoteFocus = useCallback(() => {
    dismissCalendar();
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
  }, [dismissCalendar]);

  const toggleTech = (key: (typeof PRACTICE_TECHNIQUE_KEYS)[number]) => {
    dismissCalendar();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const label = t(`techniques.${key}`);
    setSelectedTech((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const toggleCalendar = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (calendarOpen) {
      setCalendarOpen(false);
    } else {
      setCalViewYear(selectedDate.getFullYear());
      setCalViewMonth(selectedDate.getMonth());
      setCalendarOpen(true);
    }
  }, [calendarOpen, selectedDate]);

  const onBackdropPress = useCallback(() => {
    if (calendarOpen) {
      dismissCalendar();
    } else {
      dismiss();
    }
  }, [calendarOpen, dismiss, dismissCalendar]);

  const onHardwareBack = useCallback(() => {
    if (calendarOpen) {
      dismissCalendar();
      return;
    }
    dismiss();
  }, [calendarOpen, dismiss, dismissCalendar]);

  const onDurationTextChange = useCallback((text: string) => {
    setDurationText(text);
    const parsed = parseDurationMinutes(text);
    const matchesPreset =
      parsed !== null && DURATION_PRESETS.includes(parsed as (typeof DURATION_PRESETS)[number]);
    setDurationPreset(matchesPreset ? parsed : null);
  }, []);

  const selectDurationPreset = useCallback((minutes: (typeof DURATION_PRESETS)[number]) => {
    dismissCalendar();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDurationText(formatDurationValue(minutes, locale));
    setDurationPreset(minutes);
  }, [dismissCalendar, locale]);

  const onPickDay = useCallback(
    (day: number) => {
      // Keep the calendar open after selecting; it dismisses on backdrop tap,
      // scroll, or when another field opens (matches the class entry sheet).
      setSelectedDate(new Date(calViewYear, calViewMonth, day));
    },
    [calViewYear, calViewMonth],
  );

  return (
    <BottomSheetScaffold
      visible={visible}
      translateY={translateY}
      backdropAnimStyle={backdropAnimStyle}
      screenHeight={screenHeight}
      onClose={dismiss}
      onConfirm={onConfirm}
      confirmAccent={ACCENT}
      confirmLabel={t('practiceEntry.save')}
      onBackdropPress={onBackdropPress}
      onHardwareBack={onHardwareBack}
      onScrollBeginDrag={dismissCalendar}
      scrollRef={scrollRef}
    >
          <View style={styles.heroBlock}>
            <Image
              source={require('@/assets/practice-hero-icon.png')}
              style={styles.heroAvatar}
              contentFit="cover"
              accessibilityLabel={t('common.practice')}
            />
            <Text style={styles.heroTitle}>{t('practiceEntry.title')}</Text>
          </View>

            <View style={styles.fieldCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('practiceEntry.chooseDate')}
                accessibilityState={{ expanded: calendarOpen }}
                onPress={toggleCalendar}
                style={({ pressed }) => [styles.fieldRowPressable, pressed && styles.pressed]}
              >
                <View style={styles.fieldRow}>
                  <Text style={styles.fieldLabel}>{t('common.date')}</Text>
                  <View style={styles.dateValuePill}>
                    <Text style={styles.dateValuePillText}>{formatSheetDate(selectedDate, locale)}</Text>
                  </View>
                </View>
              </Pressable>
              {calendarOpen ? (
                <InlineMonthCalendar
                  viewYear={calViewYear}
                  viewMonth={calViewMonth}
                  onViewChange={(y, m) => {
                    setCalViewYear(y);
                    setCalViewMonth(m);
                  }}
                  selectedDate={selectedDate}
                  onSelectDay={onPickDay}
                  accentColor={PRACTICE_ACCENT}
                  accentSoftColor={PRACTICE_ACCENT_SOFT}
                />
              ) : null}
            </View>

            <View style={styles.durationCard}>
              <TextInput
                style={styles.durationInput}
                placeholder={t('common.duration')}
                placeholderTextColor={colors.placeholder}
                value={durationText}
                onChangeText={onDurationTextChange}
                onFocus={dismissCalendar}
                keyboardType="default"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View style={styles.durationQuickRow}>
                {DURATION_PRESETS.map((m) => {
                  const on = durationPreset === m;
                  return (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => selectDurationPreset(m)}
                      style={({ pressed }) => [
                        styles.durationQuick,
                        on ? styles.durationQuickOn : styles.durationQuickOff,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.durationQuickLabel, on && styles.durationQuickLabelOn]}>{formatDurationValue(m, locale)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Text style={styles.sectionTitle}>{t('practiceEntry.techniques')}</Text>
            <View style={styles.chipWrap}>
              {PRACTICE_TECHNIQUE_KEYS.map((key) => {
                const label = t(`techniques.${key}`);
                const on = selectedTech.includes(label);
                return (
                  <Pressable
                    key={key}
                    onPress={() => toggleTech(key)}
                    style={({ pressed }) => [
                      styles.chip,
                      on ? styles.chipOn : styles.chipOff,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
                    {on ? (
                      <Text style={styles.chipRemove} accessibilityLabel={t('practiceEntry.removeTechnique', { name: label })}>
                        {' '}
                        ×
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <NoteField value={noteText} onChangeText={setNoteText} onFocus={onNoteFocus} />
    </BottomSheetScaffold>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  heroBlock: {
    alignItems: 'center',
    marginBottom: 20,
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
    marginBottom: 22,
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
  dateValuePill: {
    backgroundColor: ACCENT_PILL_BG,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    maxWidth: '58%',
  },
  dateValuePillText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: ACCENT,
    letterSpacing: letterTight,
  },
  durationCard: {
    backgroundColor: c.cardBackground,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    marginBottom: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  durationInput: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    paddingVertical: 10,
    marginBottom: 14,
  },
  durationQuickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  durationQuick: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
  },
  durationQuickOn: {
    backgroundColor: ACCENT,
  },
  durationQuickOff: {
    backgroundColor: c.progressTrack,
  },
  durationQuickLabel: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  durationQuickLabelOn: {
    color: '#fff',
  },
  sectionTitle: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginBottom: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
  },
  chipOn: {
    backgroundColor: ACCENT,
  },
  chipOff: {
    backgroundColor: c.chipOffBackground,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.chipOffBorder,
  },
  chipText: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  chipTextOn: {
    color: '#fff',
  },
  chipRemove: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: '#fff',
    marginLeft: 2,
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.88,
  },
});
