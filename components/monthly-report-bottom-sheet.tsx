import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot from 'react-native-view-shot';

import { BottomSheetScaffold } from '@/components/bottom-sheet-scaffold';
import {
  MONTHLY_REPORT_BACKGROUNDS,
  pickRandomReportBackgroundIndex,
} from '@/constants/monthly-report-backgrounds';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useBottomSheetAnimation } from '@/hooks/use-bottom-sheet-animation';
import { formatMonthLong } from '@/utils/locale-format';
import type { MonthlyReportData } from '@/utils/monthly-report-data';

const CARD_ASPECT = 1.2;
const SHEET_HEIGHT_FRACTION = 0.62;
const HEADER_HEIGHT_EST = 96;
const CARD_HORIZONTAL_INSET = 12;
const SHARE_CAPTURE_OPTIONS = {
  format: 'png' as const,
  quality: 1,
  result: 'tmpfile' as const,
};

type Props = {
  visible: boolean;
  reportData: MonthlyReportData;
  onClose: () => void;
};

export function MonthlyReportBottomSheet({ visible, reportData, onClose }: Props) {
  const styles = useMemo(() => createStyles(), []);
  const insets = useSafeAreaInsets();
  const { t, locale } = useTranslation();
  const cardRef = useRef<ViewShot>(null);
  const [backgroundIndex, setBackgroundIndex] = useState(() =>
    pickRandomReportBackgroundIndex(),
  );

  const { translateY, closeAnimated, openAnimated, resetInstant, backdropAnimStyle, screenHeight } =
    useBottomSheetAnimation(onClose, { sheetHeightFraction: SHEET_HEIGHT_FRACTION });

  const dismiss = useCallback(() => {
    closeAnimated();
  }, [closeAnimated]);

  useEffect(() => {
    if (!visible) {
      resetInstant();
      return;
    }
    setBackgroundIndex(pickRandomReportBackgroundIndex());
    openAnimated();
  }, [visible, openAnimated, resetInstant]);

  const monthLabel = formatMonthLong(reportData.reportMonth, locale);
  const shareMessage = t('monthlyReport.shareMessage', {
    month: monthLabel,
    classes: reportData.classCount,
    hours: reportData.trainingHoursDisplay,
  });

  const onShare = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const uri = await cardRef.current?.capture?.();
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: t('monthlyReport.shareTitle'),
          UTI: 'public.png',
        });
        return;
      }
    } catch {
      // Fall through to text share.
    }

    try {
      await Share.share({ message: shareMessage });
    } catch {
      // User cancelled or share unavailable.
    }
  }, [shareMessage, t]);

  const screenWidth = Dimensions.get('window').width;
  const sheetHeight = screenHeight * SHEET_HEIGHT_FRACTION;
  const availableHeight =
    sheetHeight - HEADER_HEIGHT_EST - Math.max(insets.bottom, 8);
  const maxWidth = screenWidth - CARD_HORIZONTAL_INSET * 2;

  // Fill vertical space first so the card reads large inside the half sheet.
  let cardHeight = availableHeight;
  let cardWidth = cardHeight / CARD_ASPECT;
  if (cardWidth > maxWidth) {
    cardWidth = maxWidth;
    cardHeight = cardWidth * CARD_ASPECT;
  }

  const statScale = cardWidth / maxWidth;
  const monthTitleSize = 30 * statScale;
  const statNumberSize = 92 * statScale;
  const statNumberLineHeight = 98 * statScale;
  const statLabelSize = 21 * statScale;
  const cardPaddingH = 28 * statScale;
  const cardPaddingTop = 30 * statScale;
  const cardPaddingBottom = 38 * statScale;

  return (
    <BottomSheetScaffold
      visible={visible}
      translateY={translateY}
      backdropAnimStyle={backdropAnimStyle}
      screenHeight={screenHeight}
      sheetHeightFraction={SHEET_HEIGHT_FRACTION}
      centerContent
      onClose={dismiss}
      onConfirm={onShare}
      confirmIcon="share"
      confirmAccent="#000"
      confirmLabel={t('monthlyReport.share')}
      contentContainerStyle={styles.sheetContent}
    >
      <ViewShot
        ref={cardRef}
        options={SHARE_CAPTURE_OPTIONS}
        style={[styles.captureRoot, { width: cardWidth, height: cardHeight }]}
      >
        <View
          collapsable={false}
          style={[styles.reportCard, { width: cardWidth, height: cardHeight }]}
        >
          <Image
            source={MONTHLY_REPORT_BACKGROUNDS[backgroundIndex]}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel={t('monthlyReport.cardA11y', { month: monthLabel })}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.55)']}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.cardContent,
              {
                paddingHorizontal: cardPaddingH,
                paddingTop: cardPaddingTop,
                paddingBottom: cardPaddingBottom,
              },
            ]}
          >
            <Text style={[styles.monthTitle, { fontSize: monthTitleSize }]}>{monthLabel}</Text>
            <View style={styles.statsBlock}>
              <View style={styles.statRow}>
                <Text
                  style={[
                    styles.statNumber,
                    { fontSize: statNumberSize, lineHeight: statNumberLineHeight },
                  ]}
                >
                  {reportData.classCount}
                </Text>
                <Text style={[styles.statLabel, { fontSize: statLabelSize }]}>
                  {t('monthlyReport.classes')}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text
                  style={[
                    styles.statNumber,
                    { fontSize: statNumberSize, lineHeight: statNumberLineHeight },
                  ]}
                >
                  {reportData.trainingHoursDisplay}
                </Text>
                <Text style={[styles.statLabel, { fontSize: statLabelSize }]}>
                  {t('monthlyReport.hrsTraining')}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ViewShot>
    </BottomSheetScaffold>
  );
}

const createStyles = () =>
  StyleSheet.create({
    sheetContent: {
      paddingHorizontal: CARD_HORIZONTAL_INSET,
    },
    captureRoot: {
      backgroundColor: 'transparent',
    },
    reportCard: {
      borderRadius: 28,
      overflow: 'hidden',
      backgroundColor: 'transparent',
    },
    cardContent: {
      flex: 1,
      justifyContent: 'space-between',
    },
    monthTitle: {
      fontFamily: sfPro,
      fontSize: 20,
      fontWeight: weightSemibold,
      color: '#fff',
      letterSpacing: letterTight,
    },
    statsBlock: {
      gap: 12,
    },
    statRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 14,
    },
    statNumber: {
      fontFamily: 'AbrilFatface_400Regular',
      fontSize: 72,
      lineHeight: 78,
      color: '#fff',
      includeFontPadding: false,
    },
    statLabel: {
      fontFamily: sfPro,
      fontSize: 18,
      fontWeight: weightSemibold,
      color: '#fff',
      letterSpacing: letterTight,
      marginBottom: 6,
    },
  });
