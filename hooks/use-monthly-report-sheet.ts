import { useCallback, useState } from 'react';

import { useClassLog } from '@/contexts/class-log-context';
import { usePracticeLog } from '@/contexts/practice-log-context';
import {
  buildMonthReportData,
  type MonthlyReportData,
} from '@/utils/monthly-report-data';

export function useMonthlyReportSheet() {
  const { entries: classEntries } = useClassLog();
  const { entries: practiceEntries } = usePracticeLog();
  const [visible, setVisible] = useState(false);
  const [reportData, setReportData] = useState<MonthlyReportData | null>(null);

  const openForMonth = useCallback(
    (year: number, month: number) => {
      setReportData(buildMonthReportData(classEntries, practiceEntries, year, month));
      setVisible(true);
    },
    [classEntries, practiceEntries],
  );

  const close = useCallback(() => {
    setVisible(false);
  }, []);

  return {
    visible,
    reportData,
    openForMonth,
    close,
  };
}
