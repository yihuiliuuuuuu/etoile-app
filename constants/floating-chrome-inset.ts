import { Platform } from 'react-native';

export const FLOATING_CHROME_BASE_BOTTOM = 18;

/** Bottom offset for floating tab bar + FAB; clears Android system navigation. */
export function floatingChromeBottom(safeBottom: number): number {
  if (Platform.OS !== 'android') return FLOATING_CHROME_BASE_BOTTOM;
  return FLOATING_CHROME_BASE_BOTTOM + Math.max(safeBottom, 20);
}
