import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { formatMonthLong } from '@/utils/locale-format';

type Props = {
  month: Date;
  onPress: () => void;
};

export function MonthlyReportBanner({ month, onPress }: Props) {
  const { t, locale } = useTranslation();
  const styles = useMemo(() => createStyles(), []);
  const monthLabel = formatMonthLong(month, locale);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('monthlyReport.bannerA11y', { month: monthLabel })}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
    >
      <Image
        source={require('@/assets/monthly-report/banner.png')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityIgnoresInvertColors
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.28)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <Text style={styles.title}>{t('monthlyReport.bannerTitle', { month: monthLabel })}</Text>
        <View style={styles.viewRow}>
          <Text style={styles.viewLabel}>{t('monthlyReport.bannerView')}</Text>
          <Text style={styles.viewArrow}>→</Text>
        </View>
      </View>
    </Pressable>
  );
}

const createStyles = () =>
  StyleSheet.create({
    banner: {
      height: 112,
      borderRadius: 20,
      overflow: 'hidden',
      marginBottom: 28,
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 22,
      paddingVertical: 18,
    },
    title: {
      fontFamily: sfPro,
      fontSize: 18,
      fontWeight: weightSemibold,
      color: '#fff',
      letterSpacing: letterTight,
      marginBottom: 6,
    },
    viewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    viewLabel: {
      fontFamily: sfPro,
      fontSize: 15,
      fontWeight: weightSemibold,
      color: 'rgba(255,255,255,0.92)',
      letterSpacing: letterTight,
    },
    viewArrow: {
      fontFamily: sfPro,
      fontSize: 16,
      fontWeight: weightSemibold,
      color: 'rgba(255,255,255,0.92)',
      marginTop: -1,
    },
    pressed: {
      opacity: 0.92,
    },
  });
