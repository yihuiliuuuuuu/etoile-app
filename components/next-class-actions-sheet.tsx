import { BlurView } from 'expo-blur';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

const OPEN_DURATION = 280;
const CLOSE_DURATION = 220;
const DRAG_CLOSE_DISTANCE = 110;
const DRAG_CLOSE_VELOCITY = 800;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  visible: boolean;
  onClose: () => void;
  onAddToCalendar: () => void;
  onOpenMap: () => void;
};

export function NextClassActionsSheet({
  visible,
  onClose,
  onAddToCalendar,
  onOpenMap,
}: Props) {
  const insets = useSafeAreaInsets();
  const colors = useAppColors();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const blurTint = colorScheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight';
  const [mounted, setMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(360);

  const hiddenOffset = sheetHeight + insets.bottom + 40;
  const translateY = useSharedValue(hiddenOffset);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = hiddenOffset;
      translateY.value = withTiming(0, { duration: OPEN_DURATION });
      backdropOpacity.value = withTiming(1, { duration: OPEN_DURATION });
    } else if (mounted) {
      backdropOpacity.value = withTiming(0, { duration: CLOSE_DURATION });
      translateY.value = withTiming(hiddenOffset, { duration: CLOSE_DURATION }, (finished) => {
        'worklet';
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const dragGesture = Gesture.Pan()
    .activeOffsetY(10)
    .failOffsetY(-10)
    .onUpdate((e) => {
      'worklet';
      translateY.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      'worklet';
      if (e.translationY > DRAG_CLOSE_DISTANCE || e.velocityY > DRAG_CLOSE_VELOCITY) {
        runOnJS(onClose)();
      } else {
        translateY.value = withTiming(0, { duration: 180 });
      }
    });

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        <AnimatedPressable style={[styles.backdrop, backdropStyle]} onPress={onClose} />
        <View style={styles.container} pointerEvents="box-none">
          <GestureDetector gesture={dragGesture}>
            <Animated.View
              style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }, sheetStyle]}
              onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
            >
              <BlurView
                intensity={Platform.OS === 'ios' ? 60 : 90}
                tint={blurTint}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.handle} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('nextClass.addCalendar')}
                onPress={onAddToCalendar}
                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              >
                <Text style={styles.actionIcon}>🗓️</Text>
                <Text style={styles.actionLabel}>{t('nextClass.addCalendar')}</Text>
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('nextClass.openMaps')}
                onPress={onOpenMap}
                style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              >
                <Text style={styles.actionIcon}>📍</Text>
                <Text style={styles.actionLabel}>{t('nextClass.openMaps')}</Text>
              </Pressable>
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
  },
  sheet: {
    backgroundColor:
      Platform.OS === 'ios' ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.82)',
    borderRadius: 40,
    paddingTop: 10,
    paddingHorizontal: 8,
    marginBottom: 8,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.sheetHeaderBorder,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.sheetHandle,
    marginBottom: 12,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionLabel: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.sheetHeaderBorder,
    marginHorizontal: 18,
  },
  pressed: {
    opacity: 0.6,
  },
});
