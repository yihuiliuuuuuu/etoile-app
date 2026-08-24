import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'etoile_monthly_report_shown_month_v1';
const RETURNING_USER_KEY = 'etoile_app_returning_user_v1';

export function currentMonthKey(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}`;
}

export async function isReturningUser(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(RETURNING_USER_KEY);
    return value === 'true';
  } catch {
    return false;
  }
}

/** Marks the current install as having opened the app at least once before. */
export async function markReturningUser(): Promise<void> {
  try {
    await AsyncStorage.setItem(RETURNING_USER_KEY, 'true');
  } catch {
    // Ignore — next launch can retry.
  }
}

export async function shouldShowMonthlyReport(now = new Date()): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return stored !== currentMonthKey(now);
  } catch {
    return false;
  }
}

export async function markMonthlyReportShown(now = new Date()): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, currentMonthKey(now));
  } catch {
    // Ignore — sheet can still dismiss without persisting.
  }
}

/** Dev helper — call from a debug menu if needed. */
export async function clearMonthlyReportShown(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function clearReturningUser(): Promise<void> {
  await AsyncStorage.removeItem(RETURNING_USER_KEY);
}
