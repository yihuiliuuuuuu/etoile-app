import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CLASSES_ACCENT, PRACTICE_ACCENT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useClassLog } from '@/contexts/class-log-context';
import { usePracticeLog } from '@/contexts/practice-log-context';

const COUNTDOWN_START = 3;
const HOLD_TO_END_MS = 800;

function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    const mm = String(minutes).padStart(2, '0');
    return `${hours}:${mm}:${ss}`;
  }
  return `${minutes}:${ss}`;
}

export default function DanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { variant } = useLocalSearchParams<{ variant?: string }>();
  const isPractice = variant === 'practice';
  const accent = isPractice ? PRACTICE_ACCENT : CLASSES_ACCENT;

  const { addEntry: addPracticeEntry } = usePracticeLog();
  const { addEntry: addClassEntry } = useClassLog();

  const [count, setCount] = useState(COUNTDOWN_START);
  const [phase, setPhase] = useState<'countdown' | 'running'>('countdown');
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showEndHint, setShowEndHint] = useState(false);

  const elapsedRef = useRef(0);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endedRef = useRef(false);
  const holdRing = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (phase !== 'countdown') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const id = setInterval(() => {
      setCount((c) => {
        if (c <= 1) {
          clearInterval(id);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setPhase('running');
          return 0;
        }
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'running' || paused) return;
    const id = setInterval(() => {
      setElapsed((s) => {
        const next = s + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, paused]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const togglePause = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPaused((p) => !p);
    setShowEndHint(false);
  }, []);

  const close = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, [router]);

  const endDance = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const nowISO = new Date().toISOString();
    const minutes = Math.max(1, Math.round(elapsedRef.current / 60));

    if (isPractice) {
      void addPracticeEntry({
        dateISO: nowISO,
        durationMinutes: minutes,
        techniques: [],
        notes: '',
      });
      router.replace('/practice');
    } else {
      void addClassEntry({
        dateTimeISO: nowISO,
        school: '',
        techniques: [],
        notes: '',
      });
      router.replace('/classes');
    }
  }, [addClassEntry, addPracticeEntry, isPractice, router]);

  const onEndPressIn = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowEndHint(true);
    Animated.timing(holdRing, {
      toValue: 1,
      duration: HOLD_TO_END_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      endDance();
    }, HOLD_TO_END_MS);
  }, [endDance, holdRing]);

  const onEndPressOut = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    Animated.timing(holdRing, {
      toValue: 0,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [holdRing]);

  return (
    <View style={[styles.screen, { backgroundColor: accent }]}>
      <StatusBar style="light" />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('dance.close')}
        onPress={close}
        style={({ pressed }) => [styles.close, { top: insets.top + 8 }, pressed && styles.pressed]}
        hitSlop={12}
      >
        <Text style={styles.closeGlyph}>✕</Text>
      </Pressable>

      {phase === 'running' && paused && showEndHint ? (
        <Text style={[styles.endHint, { top: insets.top + 56 }]}>{t('dance.endHint')}</Text>
      ) : null}

      {phase === 'countdown' ? (
        <View style={styles.center}>
          <Text style={styles.countNumber}>{count}</Text>
        </View>
      ) : (
        <View style={styles.center}>
          <Text style={styles.time}>{formatElapsed(elapsed)}</Text>
          <Text style={styles.timeLabel}>{t('dance.time')}</Text>

          {paused ? (
            <View style={styles.controlsRow}>
              <View style={styles.controlSlot}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.holdRing,
                    {
                      opacity: holdRing,
                      transform: [
                        {
                          scale: holdRing.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.85, 1.18],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('dance.endConfirm')}
                  onPressIn={onEndPressIn}
                  onPressOut={onEndPressOut}
                  style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
                >
                  <View style={[styles.stopSquare, { backgroundColor: accent }]} />
                </Pressable>
              </View>

              <View style={styles.controlSlot}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('dance.resume')}
                  onPress={togglePause}
                  style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
                >
                  <View style={[styles.playTriangle, { borderLeftColor: accent }]} />
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('dance.pause')}
              onPress={togglePause}
              style={({ pressed }) => [styles.controlBtn, styles.controlBtnSolo, pressed && styles.pressed]}
            >
              <View style={styles.pauseIcon}>
                <View style={[styles.pauseBar, { backgroundColor: accent }]} />
                <View style={[styles.pauseBar, { backgroundColor: accent }]} />
              </View>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const CONTROL_SIZE = 66;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    position: 'absolute',
    right: 20,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  closeGlyph: {
    fontFamily: sfPro,
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 26,
    fontWeight: weightSemibold,
  },
  endHint: {
    position: 'absolute',
    alignSelf: 'center',
    fontFamily: sfPro,
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countNumber: {
    fontFamily: 'AbrilFatface_400Regular',
    color: '#ffffff',
    fontSize: 140,
    letterSpacing: letterTight,
    includeFontPadding: false,
  },
  time: {
    fontFamily: 'AbrilFatface_400Regular',
    color: '#ffffff',
    fontSize: 84,
    letterSpacing: letterTight,
    includeFontPadding: false,
  },
  timeLabel: {
    fontFamily: sfPro,
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 16,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
    marginTop: 6,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 44,
    marginTop: 36,
  },
  controlSlot: {
    width: CONTROL_SIZE,
    height: CONTROL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtn: {
    width: CONTROL_SIZE,
    height: CONTROL_SIZE,
    borderRadius: CONTROL_SIZE / 2,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  controlBtnSolo: {
    marginTop: 36,
  },
  holdRing: {
    position: 'absolute',
    width: CONTROL_SIZE + 18,
    height: CONTROL_SIZE + 18,
    borderRadius: (CONTROL_SIZE + 18) / 2,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  stopSquare: {
    width: 22,
    height: 22,
    borderRadius: 5,
  },
  pauseIcon: {
    flexDirection: 'row',
    gap: 6,
  },
  pauseBar: {
    width: 6,
    height: 24,
    borderRadius: 3,
  },
  playTriangle: {
    width: 0,
    height: 0,
    marginLeft: 4,
    borderTopWidth: 13,
    borderBottomWidth: 13,
    borderLeftWidth: 22,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  pressed: {
    opacity: 0.85,
  },
});
