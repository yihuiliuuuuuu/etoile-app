import { useCallback, useMemo } from 'react';
import { Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  SHEET_BACKDROP_CLOSE,
  SHEET_CLOSE,
  SHEET_OPEN,
} from '@/constants/bottom-sheet-transition';
import { Platform } from 'react-native';

/** Matches `BottomSheetScaffold` top inset. */
const TOP_GAP = 10;

type Options = {
  sheetHeightFraction?: number;
};

export function useBottomSheetAnimation(onClose: () => void, options?: Options) {
  const insets = useSafeAreaInsets();
  const screenH = Dimensions.get('window').height;

  const hiddenOffset = useMemo(() => {
    const sheetHeight =
      options?.sheetHeightFraction != null
        ? screenH * options.sheetHeightFraction
        : screenH - insets.top - TOP_GAP;
    return sheetHeight + Math.max(insets.bottom, 16) + 32;
  }, [insets.bottom, insets.top, options?.sheetHeightFraction, screenH]);

  const translateY = useSharedValue(hiddenOffset);
  const backdropOpacity = useSharedValue(0);

  const openAnimated = useCallback(() => {
    cancelAnimation(translateY);
    cancelAnimation(backdropOpacity);
    translateY.value = hiddenOffset;
    backdropOpacity.value = 0;

    const startSlide = () => {
      backdropOpacity.value = withTiming(1, SHEET_OPEN);
      translateY.value = withTiming(0, SHEET_OPEN);
    };

    if (Platform.OS === 'android') {
      // On Android the native modal window creation + the content's initial
      // render/layout saturate the JS thread on the first frames after mount.
      // Starting the slide there drops frames and makes the sheet jump mid-way.
      // Wait two frames so the modal is presented and laid out, then ease up
      // from a clean frame.
      requestAnimationFrame(() => requestAnimationFrame(startSlide));
    } else {
      startSlide();
    }
  }, [backdropOpacity, hiddenOffset, translateY]);

  const resetInstant = useCallback(() => {
    cancelAnimation(translateY);
    cancelAnimation(backdropOpacity);
    translateY.value = hiddenOffset;
    backdropOpacity.value = 0;
  }, [backdropOpacity, hiddenOffset, translateY]);

  const closeAnimated = useCallback(() => {
    cancelAnimation(translateY);
    cancelAnimation(backdropOpacity);

    const remaining = Math.max(hiddenOffset - translateY.value, 0);
    const progress = hiddenOffset > 0 ? Math.min(remaining / hiddenOffset, 1) : 1;
    const minProgress = Platform.OS === 'android' ? 0.55 : 0.35;
    const sheetDuration = Math.round(SHEET_CLOSE.duration * Math.max(progress, minProgress));
    const sheetClose = { duration: sheetDuration, easing: SHEET_CLOSE.easing };
    const backdropClose = {
      duration: sheetDuration,
      easing: SHEET_BACKDROP_CLOSE.easing,
    };

    backdropOpacity.value = withTiming(0, backdropClose);
    translateY.value = withTiming(hiddenOffset, sheetClose, (finished) => {
      if (finished) {
        runOnJS(onClose)();
      }
    });
  }, [backdropOpacity, hiddenOffset, onClose, translateY]);

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return {
    translateY,
    closeAnimated,
    openAnimated,
    resetInstant,
    backdropAnimStyle,
    screenHeight: screenH,
  };
}
