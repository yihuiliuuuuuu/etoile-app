import { Platform, type TextStyle } from 'react-native';

export const screenBackground = '#f1f2f5';

/** iOS system font. On Android, omit fontFamily so Roboto honors fontWeight. */
export const sfPro = Platform.select({
  ios: 'System',
  android: undefined,
  default: 'system-ui',
});

export const letterTight = -0.45;
export const weightSemibold = '600' as const;

/** Semibold body text — Android ignores fontWeight when fontFamily is set. */
export const semiboldFont: Pick<TextStyle, 'fontFamily' | 'fontWeight'> =
  Platform.OS === 'android'
    ? { fontWeight: weightSemibold }
    : { fontFamily: sfPro, fontWeight: weightSemibold };
