import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { type ReactNode, useMemo, useState } from 'react';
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
import type { AppColorsPalette } from '@/constants/app-colors';
import { SHEET_SNAP_BACK } from '@/constants/bottom-sheet-transition';
import { sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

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
  /** Header action icon when `onConfirm` is set. Defaults to checkmark. */
  confirmIcon?: 'check' | 'share';
  confirmAccent: string;
  confirmDisabled?: boolean;
  confirmLabel?: string;
  closeLabel?: string;
  onBackdropPress?: () => void;
  onHardwareBack?: () => void;
  onScrollBeginDrag?: () => void;
  scrollRef?: React.Ref<Animated.ScrollView>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Fraction of screen height for the sheet. Defaults to full height minus top inset. */
  sheetHeightFraction?: number;
  /** Vertically center children below the header instead of scrolling. */
  centerContent?: boolean;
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
  confirmIcon = 'check',
  confirmAccent,
  confirmDisabled = false,
  confirmLabel,
  closeLabel,
  onBackdropPress,
  onHardwareBack,
  onScrollBeginDrag,
  scrollRef,
  contentContainerStyle,
  sheetHeightFraction,
  centerContent = false,
  overlay,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  const colors = useAppColors();
  const { t } = useTranslation();
  const resolvedConfirmLabel = confirmLabel ?? t('sheet.confirm');
  const resolvedCloseLabel = closeLabel ?? t('sheet.close');
  const colorScheme = useColorScheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const blurTint = colorScheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight';
  const [headerHeight, setHeaderHeight] = useState(HEADER_HEIGHT_ESTIMATE);

  const sheetHeight =
    sheetHeightFraction != null
      ? screenHeight * sheetHeightFraction
      : screenHeight - insets.top - TOP_GAP;

  const sheetAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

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
        translateY.value = withTiming(0, SHEET_SNAP_BACK);
      }
    });

  const contentAnim = useAnimatedStyle(() => ({
    paddingBottom:
      Math.max(insets.bottom, 16) + 24 + (Platform.OS === 'ios' ? 0 : keyboard.height.value),
  }));

  const bodyContentStyle = [
    styles.scrollContent,
    centerContent ? styles.centeredContent : null,
    !centerContent ? { paddingTop: headerHeight + 4 } : null,
    contentContainerStyle,
    !centerContent ? contentAnim : null,
  ];

  const body = centerContent ? (
    <View
      style={[
        styles.centeredBody,
        { paddingTop: headerHeight, paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      <View style={bodyContentStyle}>{children}</View>
    </View>
  ) : (
    <Animated.ScrollView
      ref={scrollRef}
      style={styles.scroll}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      onScrollBeginDrag={onScrollBeginDrag}
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      contentContainerStyle={bodyContentStyle}
    >
      {children}
    </Animated.ScrollView>
  );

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

        <Animated.View
          style={[styles.sheet, { height: sheetHeight }, sheetAnim]}
          renderToHardwareTextureAndroid={Platform.OS === 'android'}
        >
          {body}

          <GestureDetector gesture={dragGesture}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 40 : 80}
            tint={blurTint}
            style={styles.headerBlur}
            onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
          >
            <View style={styles.handle} accessibilityLabel={t('sheet.handle')} />
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={resolvedCloseLabel}
                onPress={onClose}
                style={({ pressed }) => [styles.headerCircle, pressed && styles.pressed]}
              >
                <Text style={styles.closeGlyph}>×</Text>
              </Pressable>
              {onConfirm ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={resolvedConfirmLabel}
                  disabled={confirmDisabled}
                  onPress={onConfirm}
                  style={({ pressed }) => [
                    styles.headerCircle,
                    confirmIcon === 'share' && styles.shareCircle,
                    confirmIcon !== 'share' && { backgroundColor: confirmAccent },
                    confirmDisabled && styles.confirmDisabled,
                    pressed && !confirmDisabled && styles.pressed,
                  ]}
                >
                  {confirmIcon === 'share' ? (
                    <Ionicons name="share-outline" size={20} color="#fff" />
                  ) : (
                    <Text style={styles.checkGlyph}>✓</Text>
                  )}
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

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.screenBackground,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    overflow: 'hidden',
    shadowColor: c.shadowColor,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 24,
  },
  scroll: {
    flex: 1,
  },
  centeredBody: {
    flex: 1,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    borderBottomColor: c.sheetHeaderBorder,
    zIndex: 5,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.sheetHandle,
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
    backgroundColor: c.headerCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDisabled: {
    opacity: 0.45,
  },
  shareCircle: {
    backgroundColor: '#000',
  },
  closeGlyph: {
    fontFamily: sfPro,
    fontSize: 26,
    color: c.headerButtonText,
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
