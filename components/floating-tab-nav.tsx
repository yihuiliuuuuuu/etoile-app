import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import type { ComponentType, ReactNode } from 'react';
import { useCallback, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isExpoUINativeModuleAvailable } from '@/components/is-expo-ui-available';
import type { FloatingTabId } from '@/components/tab-nav-types';
import { floatingChromeBottom } from '@/constants/floating-chrome-inset';
import { PRACTICE_ACCENT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type { FloatingTabId };

type Props = {
  active: FloatingTabId;
};

function TabNavGlassShell({
  isDark,
  shellBorder,
  children,
}: {
  isDark: boolean;
  shellBorder: string;
  children: ReactNode;
}) {
  const shellStyle = [styles.blurShell, { borderColor: shellBorder }];

  if (Platform.OS === 'ios') {
    // iOS 26+: use Apple's native Liquid Glass material.
    if (isLiquidGlassAvailable()) {
      return (
        <GlassView
          style={shellStyle}
          glassEffectStyle="clear"
          isInteractive
          colorScheme={isDark ? 'dark' : 'light'}
        >
          {children}
        </GlassView>
      );
    }
    // Older iOS (< 26): fall back to the blur material.
    const blurTint = isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight';
    return (
      <BlurView intensity={68} tint={blurTint} style={shellStyle}>
        {children}
      </BlurView>
    );
  }

  // Android: use a solid frosted fill instead of expo-blur's experimental
  // dimezisBlurView, which fails to clip to this container in Expo Go and bleeds
  // a full-screen translucent tint over the whole app (very visible in dark mode).
  const frostedBase = isDark ? 'rgba(28, 28, 30, 0.9)' : 'rgba(255, 255, 255, 0.86)';

  return <View style={[shellStyle, { backgroundColor: frostedBase }]}>{children}</View>;
}

type TabSegmentProps = {
  id: FloatingTabId;
  active: FloatingTabId;
  accent: string;
  glyph: string;
  label: string;
  inactiveColor: string;
  activeGlass: string;
  activeGlassBorder: string;
  onPress: () => void;
};

function TabSegment({
  id,
  active,
  accent,
  glyph,
  label,
  inactiveColor,
  activeGlass,
  activeGlassBorder,
  onPress,
}: TabSegmentProps) {
  const isActive = active === id;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      onPress={onPress}
      style={styles.hit}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.segment,
            {
              backgroundColor: isActive ? activeGlass : 'transparent',
              borderColor: isActive ? activeGlassBorder : 'transparent',
            },
            isActive && styles.segmentActive,
            pressed && styles.segmentPressed,
          ]}
        >
          <Text style={[styles.glyph, { color: inactiveColor }, isActive && { color: accent }]}>
            {glyph}
          </Text>
          <Text style={[styles.label, { color: inactiveColor }, isActive && { color: accent }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function BlurFloatingTabNav({ active }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottom = floatingChromeBottom(insets.bottom);
  const { t } = useTranslation();
  const colors = useAppColors();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const inactiveColor = isDark ? '#d1d1d6' : '#333333';
  const shellBorder = isDark
    ? 'rgba(255, 255, 255, 0.12)'
    : // Android light mode sits on a white background, so the near-white iOS
      // border is invisible — use a faint gray hairline to help it stand out.
      Platform.OS === 'android'
      ? 'rgba(0, 0, 0, 0.06)'
      : 'rgba(255, 255, 255, 0.85)';
  const activeGlass = Platform.select({
    ios: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)',
    android: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.82)',
    default: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)',
  })!;
  const activeGlassBorder =
    Platform.OS === 'android'
      ? isDark
        ? 'rgba(255, 255, 255, 0.22)'
        : 'rgba(0, 0, 0, 0.07)'
      : isDark
        ? 'rgba(255, 255, 255, 0.2)'
        : 'rgba(255, 255, 255, 0.98)';

  const goClasses = useCallback(() => {
    if (active === 'classes') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/classes' as never);
  }, [active, router]);

  const goPractice = useCallback(() => {
    if (active === 'practice') return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.replace('/practice' as never);
  }, [active, router]);

  return (
    <View style={[styles.shellShadow, { bottom }]} pointerEvents="box-none">
      <TabNavGlassShell isDark={isDark} shellBorder={shellBorder}>
        <TabSegment
          id="classes"
          active={active}
          accent={colors.classesAccentText}
          glyph="◆"
          label={t('tabs.classes')}
          inactiveColor={inactiveColor}
          activeGlass={activeGlass}
          activeGlassBorder={activeGlassBorder}
          onPress={goClasses}
        />
        <TabSegment
          id="practice"
          active={active}
          accent={PRACTICE_ACCENT}
          glyph="●"
          label={t('tabs.practice')}
          inactiveColor={inactiveColor}
          activeGlass={activeGlass}
          activeGlassBorder={activeGlassBorder}
          onPress={goPractice}
        />
      </TabNavGlassShell>
    </View>
  );
}

// TEMPORARILY DISABLED: the beta `@expo/ui` SwiftUI tab bar aborts the app on
// launch in the iOS production/TestFlight build (uncaught native exception during
// the tabs mount, fatal under the New Architecture). Until the @expo/ui beta issue
// is resolved, always use the JS `BlurFloatingTabNav` fallback on iOS. Flip this
// back to `true` to re-enable the native SwiftUI nav once it's confirmed stable.
const USE_SWIFTUI_TAB_NAV = false;

function useSwiftTabNavIfAvailable(): ComponentType<Props> | null {
  return useMemo(() => {
    if (!USE_SWIFTUI_TAB_NAV) return null;
    if (!isExpoUINativeModuleAvailable()) return null;
    // Dynamic require so Expo Go never evaluates @expo/ui / ExpoUI views at load time.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./swift-ui-floating-tab-nav.ios').SwiftUIFloatingTabNav as ComponentType<Props>;
  }, []);
}

export function FloatingTabNav(props: Props) {
  const SwiftNav = useSwiftTabNavIfAvailable();
  if (SwiftNav) {
    return <SwiftNav {...props} />;
  }
  return <BlurFloatingTabNav {...props} />;
}

const styles = StyleSheet.create({
  shellShadow: {
    position: 'absolute',
    left: 16,
    width: 216,
    height: 62,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  blurShell: {
    flex: 1,
    borderRadius: 31,
    flexDirection: 'row',
    padding: 4,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth * 2,
    ...(Platform.OS === 'ios' ? { borderCurve: 'continuous' as const } : {}),
  },
  hit: {
    flex: 1,
    justifyContent: 'center',
  },
  segmentPressed: {
    transform: [{ scale: 0.97 }],
  },
  segment: {
    flex: 1,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segmentActive: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {},
  }),
  glyph: {
    fontFamily: sfPro,
    fontSize: 22,
    letterSpacing: letterTight,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  label: {
    fontFamily: sfPro,
    fontSize: 10,
    fontWeight: weightSemibold,
    letterSpacing: -0.35,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
});
