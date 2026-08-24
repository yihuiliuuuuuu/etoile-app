import { FloatingTabNav } from '@/components/floating-tab-nav';
import { FabSpeedDial } from '@/components/fab-speed-dial';
import { ClassEntryBottomSheet } from '@/components/class-entry-bottom-sheet';
import { MonthlyReportBottomSheet } from '@/components/monthly-report-bottom-sheet';
import { PracticeEntryBottomSheet } from '@/components/practice-entry-bottom-sheet';
import { useTranslation } from '@/contexts/locale-context';
import { useClassLog } from '@/contexts/class-log-context';
import { usePracticeLog } from '@/contexts/practice-log-context';
import { CLASSES_ACCENT, PRACTICE_ACCENT } from '@/constants/tab-colors';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FloatingTabId } from '@/components/tab-nav-types';
import { useMonthlyReportTrigger } from '@/hooks/use-monthly-report-trigger';

function TabLayoutInner() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const {
    isEditorVisible: practiceEditorVisible,
    editingEntry: practiceEditingEntry,
    openCreate: openPracticeCreate,
    closeEditor: closePracticeEditor,
  } = usePracticeLog();
  const {
    isEditorVisible: classEditorVisible,
    editingEntry: classEditingEntry,
    openCreate: openClassCreate,
    closeEditor: closeClassEditor,
  } = useClassLog();
  const { visible: monthlyReportVisible, dismiss: dismissMonthlyReport, reportData } =
    useMonthlyReportTrigger();

  const activeTab = useMemo((): FloatingTabId => {
    const p = pathname ?? '';
    return p.includes('practice') ? 'practice' : 'classes';
  }, [pathname]);

  const openFabSheet = useCallback(() => {
    if (activeTab === 'practice') {
      openPracticeCreate();
    } else {
      openClassCreate();
    }
  }, [activeTab, openClassCreate, openPracticeCreate]);

  const router = useRouter();
  const onStartDance = useCallback(() => {
    router.push({ pathname: '/dance', params: { variant: activeTab } });
  }, [activeTab, router]);

  return (
      <View style={styles.root}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: 'none' },
          }}
        >
          <Tabs.Screen name="index" options={{ href: null }} />
          <Tabs.Screen name="classes" options={{ title: t('tabs.classes') }} />
          <Tabs.Screen name="practice" options={{ title: t('tabs.practice') }} />
        </Tabs>

      <FloatingTabNav active={activeTab} />

      <FabSpeedDial
        accent={activeTab === 'practice' ? PRACTICE_ACCENT : CLASSES_ACCENT}
        addLabel={activeTab === 'practice' ? t('fab.addPractice') : t('fab.addClass')}
        startDanceLabel={activeTab === 'practice' ? t('fab.startPractice') : t('fab.startClass')}
        onAdd={openFabSheet}
        onStartDance={onStartDance}
      />

      <PracticeEntryBottomSheet
        visible={practiceEditorVisible}
        editingEntry={practiceEditingEntry}
        onClose={closePracticeEditor}
      />
      <ClassEntryBottomSheet
        visible={classEditorVisible}
        editingEntry={classEditingEntry}
        onClose={closeClassEditor}
      />
      <MonthlyReportBottomSheet
        visible={monthlyReportVisible}
        reportData={reportData}
        onClose={dismissMonthlyReport}
      />
      </View>
  );
}

export default function TabLayout() {
  return <TabLayoutInner />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
