import { BlurView } from 'expo-blur';
import { type ReactNode, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedKeyboard,
  useAnimatedStyle,
  withTiming,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetBackdrop } from '@/components/sheet-backdrop';
import { screenBackground, sfPro, weightSemibold } from '@/constants/typography';

/** Gap above a full-height sheet so the page behind peeks at the very top (iOS sheet style). */
const TOP_GAP = 10;
const HEADER_HEIGHT_ESTIMATE = 96;
/** Drag the header down past this (or fling it) to dismiss. */
const DRAG_CLOSE_DISTANCE = 120;
const DRAG_CLOSE_VELOCITY = 800;

type Props = {
  visible: boolean;
  translateY: SharedValue<number>;
  backdropAnimStyle: AnimatedStyle<ViewStyle>;
  screenHeight: number;
  /** Close (×) button + default backdrop/hardware-back action. */
  onClose: () => void;
  /** Confirm (✓) button. Omit to hide the confirm button. */
  onConfirm?: () => void;
  confirmAccent: string;
  confirmDisabled?: boolean;
  confirmLabel?: string;
  closeLabel?: string;
  onBackdropPress?: () => void;
  onHardwareBack?: () => void;
  onScrollBeginDrag?: () => void;
  scrollRef?: React.Ref<Animated.ScrollView>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Rendered above the sheet inside the modal (e.g. dialogs/overlays). */
  overlay?: ReactNode;
  children: ReactNode;
};

export function BottomSheetScaffold({
  visible,
  translateY,
  backdropAnimStyle,
  screenHeight,
  onClose,
  onConfirm,
  confirmAccent,
  confirmDisabled = false,
  confirmLabel = 'Confirm',
  closeLabel = 'Close',
  onBackdropPress,
  onHardwareBack,
  onScrollBeginDrag,
  scrollRef,
  contentContainerStyle,
  overlay,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  const [headerHeight, setHeaderHeight] = useState(HEADER_HEIGHT_ESTIMATE);

  const sheetHeight = screenHeight - insets.top - TOP_GAP;

  const sheetAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Drag the header down to dismiss; release short of the threshold springs back.
  const dragGesture = Gesture.Pan()
    .activeOffsetY(12)
    .failOffsetY(-12)
    .onUpdate((e) => {
      'worklet';
      translateY.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      'worklet';
      if (e.translationY > DRAG_CLOSE_DISTANCE || e.velocityY > DRAG_CLOSE_VELOCITY) {
        runOnJS(onClose)();
      } else {
        translateY.value = withTiming(0, { duration: 200 });
      }
    });

  // iOS auto-insets the scroll for the keyboard; pad manually on Android.
  const contentAnim = useAnimatedStyle(() => ({
    paddingBottom:
      Math.max(insets.bottom, 16) + 24 + (Platform.OS === 'ios' ? 0 : keyboard.height.value),
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onHardwareBack ?? onClose}
    >
      <GestureHandlerRootView style={styles.modalRoot}>
        <SheetBackdrop animatedStyle={backdropAnimStyle} onPress={onBackdropPress ?? onClose} />

        <Animated.View style={[styles.sheet, { height: sheetHeight }, sheetAnim]}>
          <Animated.ScrollView
            ref={scrollRef}
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            onScrollBeginDrag={onScrollBeginDrag}
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingTop: headerHeight + 4 },
              contentContainerStyle,
              contentAnim,
            ]}
          >
            {children}
          </Animated.ScrollView>

          <GestureDetector gesture={dragGesture}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 40 : 80}
            tint="systemChromeMaterialLight"
            style={styles.headerBlur}
            onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
          >
            <View style={styles.handle} accessibilityLabel="Sheet handle" />
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
                onPress={onClose}
                style={({ pressed }) => [styles.headerCircle, pressed && styles.pressed]}
              >
                <Text style={styles.closeGlyph}>×</Text>
              </Pressable>
              {onConfirm ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={confirmLabel}
                  disabled={confirmDisabled}
                  onPress={onConfirm}
                  style={({ pressed }) => [
                    styles.headerCircle,
                    { backgroundColor: confirmAccent },
                    confirmDisabled && styles.confirmDisabled,
                    pressed && !confirmDisabled && styles.pressed,
                  ]}
                >
                  <Text style={styles.checkGlyph}>✓</Text>
                </Pressable>
              ) : (
                <View style={styles.headerCircle} />
              )}
            </View>
          </BlurView>
          </GestureDetector>
        </Animated.View>

        {overlay}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: screenBackground,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 24,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  headerBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 10,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    zIndex: 5,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.12)',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e8e8ec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDisabled: {
    opacity: 0.45,
  },
  closeGlyph: {
    fontFamily: sfPro,
    fontSize: 26,
    color: '#333',
    fontWeight: weightSemibold,
    marginTop: -2,
    includeFontPadding: false,
  },
  checkGlyph: {
    fontFamily: sfPro,
    fontSize: 20,
    color: '#fff',
    fontWeight: weightSemibold,
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.88,
  },
});
