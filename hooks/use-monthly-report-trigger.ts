import { useCallback, useEffect, useMemo, useState } from 'react';

import { useClassLog } from '@/contexts/class-log-context';
import { usePracticeLog } from '@/contexts/practice-log-context';
import { buildPreviousMonthReportData } from '@/utils/monthly-report-data';
import {
  isReturningUser,
  markMonthlyReportShown,
  markReturningUser,
  shouldShowMonthlyReport,
} from '@/utils/monthly-report-storage';

export function useMonthlyReportTrigger() {
  const { entries: classEntries, loaded: classLoaded } = useClassLog();
  const { entries: practiceEntries, loaded: practiceLoaded } = usePracticeLog();
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);

  const reportData = useMemo(
    () => buildPreviousMonthReportData(classEntries, practiceEntries),
    [classEntries, practiceEntries],
  );

  useEffect(() => {
    if (!classLoaded || !practiceLoaded || checked) return;

    let cancelled = false;
    void (async () => {
      if (!(await isReturningUser())) {
        await markReturningUser();
        await markMonthlyReportShown();
        if (!cancelled) {
          setChecked(true);
        }
        return;
      }

      const show = await shouldShowMonthlyReport();
      if (!cancelled) {
        setChecked(true);
        if (show) {
          setVisible(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checked, classLoaded, practiceLoaded]);

  const dismiss = useCallback(() => {
    void markMonthlyReportShown();
    setVisible(false);
  }, []);

  return {
    visible,
    dismiss,
    reportData,
  };
}
