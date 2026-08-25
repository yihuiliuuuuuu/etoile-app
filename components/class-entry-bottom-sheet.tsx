import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type Animated from 'react-native-reanimated';

import { BottomSheetScaffold } from '@/components/bottom-sheet-scaffold';
import { InlineMonthCalendar } from '@/components/inline-month-calendar';
import { NoteField } from '@/components/note-field';
import { useBottomSheetAnimation } from '@/hooks/use-bottom-sheet-animation';
import { useStudioSuggestions } from '@/hooks/use-studio-suggestions';
import type { AppColorsPalette } from '@/constants/app-colors';
import { CLASS_TECHNIQUE_KEYS } from '@/constants/technique-keys';
import { CLASSES_ACCENT, CLASSES_ACCENT_SOFT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import type { ClassLogEntry } from '@/contexts/class-log-context';
import { useAuth } from '@/contexts/auth-context';
import { useClassLog } from '@/contexts/class-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { isSupabaseConfigured } from '@/lib/env';
import { deleteUserSchool, fetchUserSchools, insertUserSchool } from '@/services/schools-api';
import { formatSheetDate, formatTime24 } from '@/utils/locale-format';

const ACCENT = CLASSES_ACCENT;
const SCHOOLS_STORAGE_KEY = 'etoile_class_schools_v1';

const WHEEL_ITEM_H = 44;
const WHEEL_VISIBLE = 5;
const WHEEL_PAD = ((WHEEL_VISIBLE - 1) / 2) * WHEEL_ITEM_H;

type ActivePanel = 'none' | 'date' | 'time' | 'school';

function withTime(date: Date, hours: number, minutes: number) {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next;
}

type TimeWheelColumnProps = {
  values: number[];
  selected: number;
  onSelect: (v: number) => void;
  format: (v: number) => string;
  wheelStyles: ReturnType<typeof createWheelStyles>;
};

function TimeWheelColumn({ values, selected, onSelect, format, wheelStyles }: TimeWheelColumnProps) {
  const scrollRef = useRef<ScrollView>(null);
  const selectedIndex = values.indexOf(selected);

  useEffect(() => {
    if (selectedIndex < 0) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: selectedIndex * WHEEL_ITEM_H, animated: false });
    }, 0);
    return () => clearTimeout(t);
  }, [selectedIndex]);

  const onScrollEnd = (y: number) => {
    const idx = Math.round(y / WHEEL_ITEM_H);
    const clamped = Math.max(0, Math.min(values.length - 1, idx));
    if (values[clamped] !== selected) {
      void Haptics.selectionAsync();
      onSelect(values[clamped]!);
    }
  };

  return (
    <View style={wheelStyles.column}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_H}
        decelerationRate="fast"
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: WHEEL_PAD }}
        onMomentumScrollEnd={(e) => onScrollEnd(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => onScrollEnd(e.nativeEvent.contentOffset.y)}
      >
        {values.map((v) => {
          const on = v === selected;
          return (
            <View key={v} style={wheelStyles.item}>
              <Text style={[wheelStyles.itemText, on && wheelStyles.itemTextOn]}>{format(v)}</Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function TimeWheelPicker({
  value,
  onChange,
  wheelStyles,
}: {
  value: Date;
  onChange: (d: Date) => void;
  wheelStyles: ReturnType<typeof createWheelStyles>;
}) {
  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  return (
    <View style={wheelStyles.wrap}>
      <View style={wheelStyles.highlight} pointerEvents="none" />
      <View style={wheelStyles.row}>
        <TimeWheelColumn
          values={hours}
          selected={value.getHours()}
          onSelect={(h) => onChange(withTime(value, h, value.getMinutes()))}
          format={(v) => String(v).padStart(2, '0')}
          wheelStyles={wheelStyles}
        />
        <Text style={wheelStyles.colon}>:</Text>
        <TimeWheelColumn
          values={minutes}
          selected={value.getMinutes()}
          onSelect={(m) => onChange(withTime(value, value.getHours(), m))}
          format={(v) => String(v).padStart(2, '0')}
          wheelStyles={wheelStyles}
        />
      </View>
    </View>
  );
}

const createWheelStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  wrap: {
    height: WHEEL_ITEM_H * WHEEL_VISIBLE,
    marginTop: 4,
    marginBottom: 8,
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: WHEEL_PAD,
    height: WHEEL_ITEM_H,
    borderRadius: 10,
    backgroundColor: c.wheelHighlight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  column: {
    width: 72,
    height: WHEEL_ITEM_H * WHEEL_VISIBLE,
  },
  item: {
    height: WHEEL_ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.wheelTextIdle,
    letterSpacing: letterTight,
  },
  itemTextOn: {
    color: c.textPrimary,
  },
  colon: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    marginHorizontal: 4,
    marginBottom: 2,
  },
});

function defaultClassDateTime() {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  if (d.getHours() < 9) d.setHours(10, 0, 0, 0);
  return d;
}

type Props = {
  visible: boolean;
  editingEntry: ClassLogEntry | null;
  onClose: () => void;
};

export function ClassEntryBottomSheet({ visible, editingEntry, onClose }: Props) {
  const colors = useAppColors();
  const { t, locale } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const wheelStyles = useMemo(() => createWheelStyles(colors), [colors]);
  const { addEntry, updateEntry } = useClassLog();
  const { notifyEntryCreated, isSignedIn, userId } = useAuth();
  const { translateY, closeAnimated, openAnimated, resetInstant, backdropAnimStyle, screenHeight } =
    useBottomSheetAnimation(onClose);

  const [selectedTech, setSelectedTech] = useState<string[]>([]);
  const [selectedDateTime, setSelectedDateTime] = useState(() => {
    const d = new Date(2026, 3, 20, 10, 0, 0, 0);
    return d;
  });
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');
  const [calViewYear, setCalViewYear] = useState(2026);
  const [calViewMonth, setCalViewMonth] = useState(3);
  const [schools, setSchools] = useState<string[]>([]);
  const [selectedSchool, setSelectedSchool] = useState<string>('');
  const [addSchoolOpen, setAddSchoolOpen] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [noteText, setNoteText] = useState('');
  const scrollRef = useRef<Animated.ScrollView>(null);
  const { suggestions, loading: suggestionsLoading } = useStudioSuggestions(
    newSchoolName,
    addSchoolOpen,
  );

  const dismiss = useCallback(() => {
    Keyboard.dismiss();
    setActivePanel('none');
    setAddSchoolOpen(false);
    closeAnimated();
  }, [closeAnimated]);

  useEffect(() => {
    if (!visible) return;
    void (async () => {
      try {
        let names: string[] = [];
        if (userId && isSupabaseConfigured()) {
          names = await fetchUserSchools(userId).catch(() => []);
        }
        if (names.length === 0) {
          const raw = await AsyncStorage.getItem(SCHOOLS_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            if (Array.isArray(parsed) && parsed.every((s) => typeof s === 'string')) {
              names = parsed;
            }
          }
        }
        const merged = [...new Set(names)];
        if (editingEntry?.school && !merged.includes(editingEntry.school)) {
          merged.push(editingEntry.school);
        }
        setSchools(merged);
        if (!editingEntry) {
          setSelectedSchool(merged[0] ?? '');
        }
      } catch {
        /* keep defaults */
      }
    })();
  }, [visible, editingEntry, userId]);

  useEffect(() => {
    if (!visible) {
      resetInstant();
      return;
    }
    const initial = editingEntry
      ? new Date(editingEntry.dateTimeISO)
      : defaultClassDateTime();
    setSelectedTech(editingEntry ? [...editingEntry.techniques] : []);
    setNoteText(editingEntry?.notes ?? '');
    setSelectedDateTime(initial);
    setCalViewYear(initial.getFullYear());
    setCalViewMonth(initial.getMonth());
    setSelectedSchool(editingEntry?.school ?? '');
    setActivePanel('none');
    setAddSchoolOpen(false);
    setNewSchoolName('');
    openAnimated();
  }, [visible, editingEntry, openAnimated, resetInstant]);

  const persistSchools = useCallback(
    (list: string[], addedName?: string) => {
      void AsyncStorage.setItem(SCHOOLS_STORAGE_KEY, JSON.stringify(list));
      if (addedName && userId && isSupabaseConfigured()) {
        void insertUserSchool(userId, addedName).catch(() => {});
      }
    },
    [userId],
  );

  const dismissPanels = useCallback(() => {
    setActivePanel('none');
    setAddSchoolOpen(false);
  }, []);

  const onNoteFocus = useCallback(() => {
    dismissPanels();
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
  }, [dismissPanels]);

  const onConfirm = useCallback(() => {
    if (!selectedSchool.trim()) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setActivePanel('school');
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const payload = {
      dateTimeISO: selectedDateTime.toISOString(),
      school: selectedSchool,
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
      notifyEntryCreated('classes', true);
    }
  }, [
    addEntry,
    dismiss,
    editingEntry,
    isSignedIn,
    noteText,
    notifyEntryCreated,
    selectedDateTime,
    selectedSchool,
    selectedTech,
    updateEntry,
  ]);

  const toggleTech = (key: (typeof CLASS_TECHNIQUE_KEYS)[number]) => {
    dismissPanels();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const label = t(`techniques.${key}`);
    setSelectedTech((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const openDatePanel = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCalViewYear(selectedDateTime.getFullYear());
    setCalViewMonth(selectedDateTime.getMonth());
    setActivePanel((p) => (p === 'date' ? 'none' : 'date'));
    setAddSchoolOpen(false);
  }, [selectedDateTime]);

  const openTimePanel = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActivePanel((p) => (p === 'time' ? 'none' : 'time'));
    setAddSchoolOpen(false);
  }, []);

  const openSchoolPanel = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActivePanel((p) => (p === 'school' ? 'none' : 'school'));
    setAddSchoolOpen(false);
  }, []);

  const onPickDay = useCallback(
    (day: number) => {
      const next = new Date(
        calViewYear,
        calViewMonth,
        day,
        selectedDateTime.getHours(),
        selectedDateTime.getMinutes(),
        0,
        0,
      );
      setSelectedDateTime(next);
    },
    [calViewYear, calViewMonth, selectedDateTime],
  );

  const selectSchool = useCallback((name: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSchool(name);
    setActivePanel('none');
  }, []);

  const removeSchool = useCallback(
    (name: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setSchools((prev) => {
        const next = prev.filter((s) => s !== name);
        void AsyncStorage.setItem(SCHOOLS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      setSelectedSchool((cur) => (cur === name ? '' : cur));
      if (userId && isSupabaseConfigured()) {
        void deleteUserSchool(userId, name).catch(() => {});
      }
    },
    [userId],
  );

  const addSchoolByName = useCallback(
    (rawName: string) => {
      const name = rawName.trim();
      if (!name) {
        setAddSchoolOpen(false);
        return;
      }
      setSchools((prev) => {
        if (prev.includes(name)) return prev;
        const next = [...prev, name];
        persistSchools(next, name);
        return next;
      });
      setSelectedSchool(name);
      setNewSchoolName('');
      setAddSchoolOpen(false);
      setActivePanel('school');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [persistSchools],
  );

  const submitNewSchool = useCallback(() => {
    addSchoolByName(newSchoolName);
  }, [addSchoolByName, newSchoolName]);

  const promptAddSchool = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNewSchoolName('');
    setAddSchoolOpen(true);
  }, []);

  const onBackdropPress = useCallback(() => {
    if (activePanel !== 'none' || addSchoolOpen) {
      dismissPanels();
    } else {
      dismiss();
    }
  }, [activePanel, addSchoolOpen, dismiss, dismissPanels]);

  const onHardwareBack = useCallback(() => {
    if (addSchoolOpen) {
      setAddSchoolOpen(false);
      return;
    }
    if (activePanel !== 'none') {
      dismissPanels();
      return;
    }
    dismiss();
  }, [activePanel, addSchoolOpen, dismiss, dismissPanels]);

  const datePillActive = activePanel === 'date';
  const timePillActive = activePanel === 'time';

  const addSchoolOverlay = addSchoolOpen ? (
    <View style={styles.addSchoolOverlay}>
      <Pressable style={styles.addSchoolBackdrop} onPress={() => setAddSchoolOpen(false)} />
      <View style={styles.addSchoolCard}>
        <Text style={styles.addSchoolTitle}>{t('classEntry.addSchool')}</Text>
        <TextInput
          style={styles.addSchoolInput}
          placeholder={t('classEntry.schoolName')}
          placeholderTextColor={colors.placeholder}
          value={newSchoolName}
          onChangeText={setNewSchoolName}
          autoFocus
          autoCapitalize="words"
        />
        {suggestionsLoading || suggestions.length > 0 ? (
          <View style={styles.suggestionList}>
            {suggestionsLoading && suggestions.length === 0 ? (
              <View style={styles.suggestionLoadingRow}>
                <ActivityIndicator size="small" color={ACCENT} />
                <Text style={styles.suggestionLoadingText}>{t('common.searchingStudios')}</Text>
              </View>
            ) : null}
            {suggestions.map((s) => (
              <Pressable
                key={`${s.name}-${s.subtitle}`}
                accessibilityRole="button"
                accessibilityLabel={t('classEntry.addSuggestion', { name: s.name })}
                onPress={() => addSchoolByName(s.name)}
                style={({ pressed }) => [styles.suggestionRow, pressed && styles.pressed]}
              >
                <Text style={styles.suggestionName} numberOfLines={1}>
                  {s.name}
                </Text>
                {s.subtitle ? (
                  <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                    {s.subtitle}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.addSchoolActions}>
          <Pressable
            onPress={() => setAddSchoolOpen(false)}
            style={({ pressed }) => [styles.addSchoolBtn, pressed && styles.pressed]}
          >
            <Text style={styles.addSchoolBtnCancel}>{t('common.cancel')}</Text>
          </Pressable>
          <Pressable
            onPress={submitNewSchool}
            style={({ pressed }) => [styles.addSchoolBtn, styles.addSchoolBtnPrimary, pressed && styles.pressed]}
          >
            <Text style={styles.addSchoolBtnAdd}>{t('common.add')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  ) : null;

  return (
    <BottomSheetScaffold
      visible={visible}
      translateY={translateY}
      backdropAnimStyle={backdropAnimStyle}
      screenHeight={screenHeight}
      onClose={dismiss}
      onConfirm={onConfirm}
      confirmAccent={ACCENT}
      confirmLabel={t('classEntry.save')}
      onBackdropPress={onBackdropPress}
      onHardwareBack={onHardwareBack}
      onScrollBeginDrag={dismissPanels}
      overlay={addSchoolOverlay}
      scrollRef={scrollRef}
    >
            <View style={styles.heroBlock}>
              <Image
                source={require('@/assets/class-hero.png')}
                style={styles.heroAvatar}
                contentFit="cover"
                accessibilityLabel={t('common.class')}
              />
              <Text style={styles.heroTitle}>{t('classEntry.title')}</Text>
            </View>

            <View style={styles.fieldCard}>
              <View style={styles.dateTimeRow}>
                <Text style={styles.fieldLabel}>{t('common.date')}</Text>
                <View style={styles.dateTimePills}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: datePillActive }}
                    onPress={openDatePanel}
                    style={({ pressed }) => [
                      styles.valuePill,
                      datePillActive ? styles.valuePillActive : styles.valuePillIdle,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.valuePillText,
                        datePillActive ? styles.valuePillTextActive : styles.valuePillTextIdle,
                      ]}
                    >
                      {formatSheetDate(selectedDateTime, locale)}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: timePillActive }}
                    onPress={openTimePanel}
                    style={({ pressed }) => [
                      styles.valuePill,
                      timePillActive ? styles.valuePillActive : styles.valuePillIdle,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.valuePillText,
                        timePillActive ? styles.valuePillTextActive : styles.valuePillTextIdle,
                      ]}
                    >
                      {formatTime24(selectedDateTime, locale)}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {activePanel === 'date' ? (
                <InlineMonthCalendar
                  viewYear={calViewYear}
                  viewMonth={calViewMonth}
                  onViewChange={(y, m) => {
                    setCalViewYear(y);
                    setCalViewMonth(m);
                  }}
                  selectedDate={selectedDateTime}
                  onSelectDay={onPickDay}
                  accentColor={CLASSES_ACCENT}
                  accentSoftColor={CLASSES_ACCENT_SOFT}
                />
              ) : null}

              {activePanel === 'time' ? (
                <TimeWheelPicker
                  value={selectedDateTime}
                  onChange={setSelectedDateTime}
                  wheelStyles={wheelStyles}
                />
              ) : null}

              <View style={styles.fieldDivider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('classEntry.chooseSchool')}
                accessibilityState={{ expanded: activePanel === 'school' }}
                onPress={openSchoolPanel}
                style={({ pressed }) => [styles.schoolRowPressable, pressed && styles.pressed]}
              >
                <View style={styles.schoolRow}>
                  <Text style={styles.fieldLabel}>{t('classEntry.school')}</Text>
                  <View style={styles.valuePillIdleOnly}>
                    <Text style={styles.valuePillTextIdleOnly} numberOfLines={1}>
                      {selectedSchool || t('classEntry.addSchool')}
                    </Text>
                  </View>
                </View>
              </Pressable>

              {activePanel === 'school' ? (
                <View style={styles.schoolMenu}>
                  {schools.map((school) => {
                    const selected = school === selectedSchool;
                    return (
                      <View key={school} style={styles.schoolMenuRow}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          onPress={() => selectSchool(school)}
                          style={({ pressed }) => [styles.schoolMenuSelect, pressed && styles.pressed]}
                        >
                          <Text style={styles.schoolMenuLabel} numberOfLines={1}>
                            {school}
                          </Text>
                          {selected ? <Text style={styles.schoolMenuCheck}>✓</Text> : null}
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t('classEntry.removeSchool', { school })}
                          hitSlop={8}
                          onPress={() => removeSchool(school)}
                          style={({ pressed }) => [styles.schoolMenuDelete, pressed && styles.pressed]}
                        >
                          <Text style={styles.schoolMenuDeleteText}>✕</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('classEntry.addSchool')}
                    onPress={promptAddSchool}
                    style={({ pressed }) => [styles.schoolMenuAdd, pressed && styles.pressed]}
                  >
                    <Text style={styles.schoolMenuAddText}>{t('classEntry.addSchools')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            <Text style={styles.sectionTitle}>{t('classEntry.practiced')}</Text>
            <View style={styles.chipWrap}>
              {CLASS_TECHNIQUE_KEYS.map((key) => {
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
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  dateTimePills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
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
  },
  valuePillIdle: {
    backgroundColor: c.progressTrack,
  },
  valuePillActive: {
    backgroundColor: CLASSES_ACCENT_SOFT,
  },
  valuePillText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
  valuePillTextIdle: {
    color: c.textBody,
  },
  valuePillTextActive: {
    color: ACCENT,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.border,
  },
  schoolRowPressable: {
    borderRadius: 12,
  },
  schoolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 12,
  },
  valuePillIdleOnly: {
    backgroundColor: c.progressTrack,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    maxWidth: '58%',
  },
  valuePillTextIdleOnly: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: c.textBody,
    letterSpacing: letterTight,
  },
  schoolMenu: {
    marginBottom: 8,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: c.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
  },
  schoolMenuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  schoolMenuSelect: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 8,
  },
  schoolMenuLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    flex: 1,
  },
  schoolMenuCheck: {
    fontFamily: sfPro,
    fontSize: 18,
    fontWeight: weightSemibold,
    color: ACCENT,
    marginLeft: 8,
  },
  schoolMenuDelete: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schoolMenuDeleteText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: c.deleteMuted,
    letterSpacing: letterTight,
  },
  schoolMenuAdd: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  schoolMenuAddText: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: ACCENT,
    letterSpacing: letterTight,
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
  pressed: {
    opacity: 0.88,
  },
  addSchoolOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  addSchoolBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  addSchoolCard: {
    backgroundColor: c.overlayCard,
    borderRadius: 20,
    padding: 20,
    zIndex: 1,
  },
  addSchoolTitle: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginBottom: 12,
  },
  addSchoolInput: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  suggestionList: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  suggestionLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionLoadingText: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
  },
  suggestionRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.borderSubtle,
  },
  suggestionName: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  suggestionSubtitle: {
    fontFamily: sfPro,
    fontSize: 12,
    fontWeight: weightSemibold,
    color: c.suggestionSubtext,
    letterSpacing: letterTight,
    marginTop: 2,
  },
  addSchoolActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
  },
  addSchoolBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  addSchoolBtnPrimary: {},
  addSchoolBtnCancel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.cancelText,
    letterSpacing: letterTight,
  },
  addSchoolBtnAdd: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: ACCENT,
    letterSpacing: letterTight,
  },
});
