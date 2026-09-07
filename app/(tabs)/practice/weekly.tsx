import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRACTICE_ACCENT } from '@/constants/tab-colors';
import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { usePracticeLog } from '@/contexts/practice-log-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';
import {
  buildYearWeeklyChart,
  chartMaxForHours,
  formatHoursLabel,
  yTicksForMax,
} from '@/utils/practice-activity';
import { formatWeekRange } from '@/utils/locale-format';

const ACCENT = PRACTICE_ACCENT;
const CHART_INNER_HEIGHT = 180;
const BAR_WIDTH = 36;
const BAR_COLUMN_GAP = 14;
const SIDE_PAD = 16;
const DIM_OPACITY = 0.3;
const INSIGHT_BAR_HEIGHT = 24;

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_H_SCROLL_VIEWPORT_W = SCREEN_W - 40 - 28;

export default function WeeklyPracticeDetailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t, locale } = useTranslation();
  const { entries } = usePracticeLog();
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const chartHScrollRef = useRef<ScrollView>(null);
  const didInitialChartScroll = useRef(false);

  const weeklyChart = useMemo(() => {
    const raw = buildYearWeeklyChart(entries);
    return raw.map((w) => ({
      ...w,
      rangeStr: formatWeekRange(w.weekStart, locale),
    }));
  }, [entries, locale]);
  const currentWeekIndex = Math.max(0, weeklyChart.length - 1);

  const activeIndex = selectedBarIndex ?? currentWeekIndex;
  const activeWeek = weeklyChart[activeIndex] ?? { hours: 0, rangeStr: '', key: 'empty' };

  const chartMax = useMemo(
    () => chartMaxForHours(weeklyChart.map((w) => w.hours)),
    [weeklyChart],
  );

  const insightSubtitle = useMemo(() => {
    const current = weeklyChart[activeIndex]?.hours ?? 0;
    const prev = activeIndex > 0 ? weeklyChart[activeIndex - 1]!.hours : null;
    if (prev === null) return t('weeklyPractice.insightStart');
    if (current > prev) return t('weeklyPractice.insightUp');
    if (current < prev) return t('weeklyPractice.insightDown');
    return t('weeklyPractice.insightSteady');
  }, [activeIndex, weeklyChart, t]);

  const insightBars = useMemo(() => {
    const thisWeek = weeklyChart[activeIndex];
    const lastWeek = activeIndex > 0 ? weeklyChart[activeIndex - 1] : null;
    const thisH = thisWeek?.hours ?? 0;
    const lastH = lastWeek?.hours ?? 0;
    const denom = Math.max(thisH, lastH, 1e-6);
    const isCurrentWeek = activeIndex === currentWeekIndex;
    return {
      thisHours: thisH,
      lastHours: lastH,
      thisLabel: isCurrentWeek ? t('common.thisWeek') : (thisWeek?.rangeStr ?? t('common.dash')),
      lastLabel: lastWeek ? (isCurrentWeek ? t('common.lastWeek') : lastWeek.rangeStr) : t('common.dash'),
      thisWidthPct: (thisH / denom) * 100,
      lastWidthPct: (lastH / denom) * 100,
    };
  }, [activeIndex, weeklyChart, currentWeekIndex, t]);

  const clearSelection = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBarIndex(null);
  }, []);

  const selectBar = useCallback((i: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBarIndex(i);
  }, []);

  const yTicks = useMemo(() => yTicksForMax(chartMax), [chartMax]);

  const barHeights = useMemo(
    () => weeklyChart.map((w) => Math.max(8, (w.hours / chartMax) * CHART_INNER_HEIGHT)),
    [weeklyChart, chartMax],
  );

  const chartPlotInnerWidth =
    SIDE_PAD * 2 +
    weeklyChart.length * BAR_WIDTH +
    Math.max(0, weeklyChart.length - 1) * BAR_COLUMN_GAP;
  const chartScrollWidth = 20 + chartPlotInnerWidth + 20;
  const scrollMinWidth = Math.max(chartScrollWidth, SCREEN_W - 52);

  const scrollChartToCurrentWeek = useCallback(() => {
    if (didInitialChartScroll.current || weeklyChart.length === 0) return;
    const viewportW = CHART_H_SCROLL_VIEWPORT_W;
    if (chartScrollWidth <= viewportW) {
      didInitialChartScroll.current = true;
      return;
    }
    const edge = 20;
    const barCenter =
      edge + SIDE_PAD + currentWeekIndex * (BAR_WIDTH + BAR_COLUMN_GAP) + BAR_WIDTH / 2;
    const maxX = chartScrollWidth - viewportW;
    const x = Math.max(0, Math.min(barCenter - viewportW / 2, maxX));
    chartHScrollRef.current?.scrollTo({ x, animated: false });
    didInitialChartScroll.current = true;
  }, [chartScrollWidth, currentWeekIndex, weeklyChart.length]);

  const periodSubtitle =
    activeIndex === currentWeekIndex ? t('common.thisWeek') : activeWeek.rangeStr;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Text style={styles.screenTitle}>{t('weeklyPractice.title')}</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        <View style={styles.currentBlock}>
          <View style={styles.hoursRow}>
            <Text style={styles.hoursBig}>{formatHoursLabel(activeWeek.hours)}</Text>
            <Text style={styles.hoursUnit}>
              {locale === 'de' && formatHoursLabel(activeWeek.hours) === '1'
                ? t('common.hour')
                : t('common.hours')}
            </Text>
          </View>
          <Text style={styles.rangeMuted}>{periodSubtitle}</Text>
        </View>

        <View style={styles.chartSection}>
          {weeklyChart.length === 0 ? (
            <Text style={styles.emptyChart}>{t('weeklyPractice.empty')}</Text>
          ) : (
            <View style={styles.chartRow}>
              <ScrollView
                ref={chartHScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                bounces
                nestedScrollEnabled
                contentContainerStyle={{ minWidth: scrollMinWidth }}
                onContentSizeChange={scrollChartToCurrentWeek}
              >
                <View style={[styles.chartScrollRow, { width: scrollMinWidth }]}>
                  <Pressable
                    style={styles.edgeTap}
                    onPress={clearSelection}
                    accessibilityLabel={t('common.clearBarSelection')}
                  />
                  <View style={[styles.chartPlot, { width: chartPlotInnerWidth }]}>
                    <View style={[styles.gridOverlay, { height: CHART_INNER_HEIGHT }]} pointerEvents="none">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <View
                          key={i}
                          style={[styles.gridH, { top: (i / 4) * (CHART_INNER_HEIGHT - 1) }]}
                        />
                      ))}
                    </View>
                    <View style={[styles.barsRow, { height: CHART_INNER_HEIGHT, paddingHorizontal: SIDE_PAD }]}>
                      {weeklyChart.map((week, i) => {
                        const h = barHeights[i]!;
                        const opacity =
                          selectedBarIndex === null ? 1 : selectedBarIndex === i ? 1 : DIM_OPACITY;
                        return (
                          <View key={week.key} style={styles.barColumn}>
                            <Pressable
                              style={styles.barTapClear}
                              onPress={clearSelection}
                              accessibilityLabel={t('common.clearSelection')}
                            />
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={t('weeklyPractice.hoursA11y', {
                                range: week.rangeStr,
                                hours: formatHoursLabel(week.hours),
                              })}
                              accessibilityState={{ selected: selectedBarIndex === i }}
                              onPress={() => selectBar(i)}
                              style={styles.barPress}
                            >
                              <View style={[styles.barFill, { height: h, opacity }]} />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                  <Pressable
                    style={styles.edgeTap}
                    onPress={clearSelection}
                    accessibilityLabel={t('common.clearBarSelection')}
                  />
                </View>
              </ScrollView>

              <View style={styles.yAxis}>
                {yTicks.map((tick) => (
                  <Text key={tick} style={styles.yTick}>
                    {formatHoursLabel(tick)}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>

        <View style={styles.highlightCard}>
          <Text style={styles.highlightTitle}>{t('weeklyPractice.insightTitle')}</Text>
          <Text style={styles.highlightBody}>{insightSubtitle}</Text>

          <View style={styles.highlightRows}>
            <View style={styles.hlRow}>
              <Text style={styles.hlHours}>
                {formatHoursLabel(insightBars.thisHours)}{t('weeklyPractice.hoursSuffix')}
              </Text>
              <View style={[styles.hlTrack, styles.hlTrackThisWeek]}>
                <View style={[styles.hlFillThisWeek, { width: `${insightBars.thisWidthPct}%` }]}>
                  <Text style={styles.hlBarLabelOnAccent} numberOfLines={1}>
                    {insightBars.thisLabel}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.hlRow}>
              <Text style={styles.hlHours}>
                {formatHoursLabel(insightBars.lastHours)}{t('weeklyPractice.hoursSuffix')}
              </Text>
              <View style={[styles.hlTrack, styles.hlTrackThisWeek]}>
                <View style={[styles.hlFillLastWeek, { width: `${insightBars.lastWidthPct}%` }]}>
                  <Text style={styles.hlBarLabelOnMuted} numberOfLines={1}>
                    {insightBars.lastLabel}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.screenBackground,
  },
  scroll: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.headerCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: {
    fontFamily: sfPro,
    fontSize: 28,
    color: c.headerButtonText,
    fontWeight: weightSemibold,
    marginTop: -2,
    includeFontPadding: false,
  },
  topBarSpacer: {
    width: 44,
  },
  screenTitle: {
    fontFamily: sfPro,
    fontSize: 18,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  currentBlock: {
    marginTop: 12,
    marginBottom: 28,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  hoursBig: {
    fontFamily: sfPro,
    fontSize: 44,
    fontWeight: weightSemibold,
    color: c.textStat,
    letterSpacing: letterTight,
  },
  hoursUnit: {
    fontFamily: sfPro,
    fontSize: 18,
    fontWeight: weightSemibold,
    color: c.textStat,
    letterSpacing: letterTight,
  },
  rangeMuted: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textStat,
    letterSpacing: letterTight,
    marginTop: 3,
  },
  chartSection: {
    marginBottom: 28,
  },
  emptyChart: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  chartScrollRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  edgeTap: {
    width: 20,
    height: CHART_INNER_HEIGHT + 8,
    alignSelf: 'flex-end',
  },
  chartPlot: {
    position: 'relative',
    minHeight: CHART_INNER_HEIGHT,
  },
  gridOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  gridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderTopColor: c.border,
    borderStyle: 'dotted',
    opacity: 0.85,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: BAR_COLUMN_GAP,
  },
  barColumn: {
    width: BAR_WIDTH,
    flexDirection: 'column',
    justifyContent: 'flex-end',
    height: CHART_INNER_HEIGHT,
  },
  barTapClear: {
    flex: 1,
    minHeight: 24,
  },
  barPress: {
    justifyContent: 'flex-end',
    height: CHART_INNER_HEIGHT * 0.72,
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
    backgroundColor: ACCENT,
  },
  yAxis: {
    width: 28,
    justifyContent: 'space-between',
    paddingVertical: 0,
    paddingLeft: 4,
    height: CHART_INNER_HEIGHT,
    alignSelf: 'flex-end',
  },
  yTick: {
    fontFamily: sfPro,
    fontSize: 11,
    fontWeight: weightSemibold,
    color: c.textStat,
    textAlign: 'right',
    letterSpacing: letterTight,
  },
  highlightCard: {
    backgroundColor: c.cardBackground,
    borderRadius: 28,
    padding: 22,
    shadowColor: c.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  highlightTitle: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    marginBottom: 10,
  },
  highlightBody: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.textSecondary,
    letterSpacing: letterTight,
    lineHeight: 20,
    marginBottom: 22,
  },
  highlightRows: {
    gap: 18,
  },
  hlRow: {
    gap: 8,
  },
  hlHours: {
    fontFamily: sfPro,
    fontSize: 22,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  hlTrack: {
    width: '100%',
    height: INSIGHT_BAR_HEIGHT,
    borderRadius: 12,
    backgroundColor: c.progressTrack,
    overflow: 'hidden',
  },
  hlTrackThisWeek: {
    backgroundColor: 'transparent',
  },
  hlFillThisWeek: {
    height: '100%',
    borderRadius: 12,
    backgroundColor: ACCENT,
    justifyContent: 'center',
    paddingLeft: 10,
    paddingRight: 8,
    minWidth: 0,
  },
  hlFillLastWeek: {
    height: '100%',
    borderRadius: 12,
    backgroundColor: c.barPast,
    justifyContent: 'center',
    paddingLeft: 10,
    paddingRight: 8,
    minWidth: 0,
  },
  hlBarLabelOnAccent: {
    fontFamily: sfPro,
    fontSize: 12,
    fontWeight: weightSemibold,
    color: '#fff',
    letterSpacing: letterTight,
  },
  hlBarLabelOnMuted: {
    fontFamily: sfPro,
    fontSize: 12,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
  },
  pressed: {
    opacity: 0.88,
  },
});
