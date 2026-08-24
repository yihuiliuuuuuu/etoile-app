/** Randomized full-bleed backgrounds for the monthly report card. */
export const MONTHLY_REPORT_BACKGROUNDS = [
  require('@/assets/monthly-report/bg-1.png'),
  require('@/assets/monthly-report/bg-2.png'),
  require('@/assets/monthly-report/bg-3.png'),
  require('@/assets/monthly-report/bg-4.png'),
] as const;

export function pickRandomReportBackgroundIndex(): number {
  return Math.floor(Math.random() * MONTHLY_REPORT_BACKGROUNDS.length);
}
