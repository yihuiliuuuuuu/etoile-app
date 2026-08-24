import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

const EASE_OUT = Easing.out(Easing.cubic);
const EASE_OUT_QUAD = Easing.out(Easing.quad);

/** Sheet slides up with ease-out deceleration. */
export const SHEET_OPEN = {
  duration: Platform.OS === 'android' ? 360 : 420,
  easing: EASE_OUT,
} as const;

/** Sheet slides down with ease-out — decelerates as it leaves the screen. */
export const SHEET_CLOSE = {
  duration: Platform.OS === 'android' ? 300 : 340,
  easing: EASE_OUT,
} as const;

/** Backdrop fades out in sync; slightly softer curve on Android. */
export const SHEET_BACKDROP_CLOSE = {
  duration: SHEET_CLOSE.duration,
  easing: Platform.OS === 'android' ? EASE_OUT_QUAD : EASE_OUT,
} as const;

/** Drag release when the sheet stays open. */
export const SHEET_SNAP_BACK = {
  duration: Platform.OS === 'android' ? 180 : 200,
  easing: EASE_OUT,
} as const;
