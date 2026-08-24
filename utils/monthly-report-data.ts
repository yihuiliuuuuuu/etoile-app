import type { ClassLogEntry } from '@/contexts/class-log-context';
import type { PracticeLogEntry } from '@/contexts/practice-log-context';
import { countClassesInMonth } from '@/utils/class-month-activity';
import { formatGoalHours, sumPracticeHoursInMonth } from '@/utils/goal-progress';

export type MonthlyReportData = {
  reportMonth: Date;
  classCount: number;
  trainingHours: number;
  trainingHoursDisplay: string;
};

export function buildMonthReportData(
  classEntries: ClassLogEntry[],
  practiceEntries: PracticeLogEntry[],
  year: number,
  month: number,
): MonthlyReportData {
  const reportMonth = new Date(year, month, 1);
  const trainingHours = sumPracticeHoursInMonth(practiceEntries, year, month);

  return {
    reportMonth,
    classCount: countClassesInMonth(classEntries, year, month),
    trainingHours,
    trainingHoursDisplay: formatGoalHours(trainingHours),
  };
}

/** Stats for the completed month before the current calendar month. */
export function buildPreviousMonthReportData(
  classEntries: ClassLogEntry[],
  practiceEntries: PracticeLogEntry[],
  now = new Date(),
): MonthlyReportData {
  const reportMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return buildMonthReportData(
    classEntries,
    practiceEntries,
    reportMonth.getFullYear(),
    reportMonth.getMonth(),
  );
}
