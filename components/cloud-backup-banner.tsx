import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useAuth } from '@/contexts/auth-context';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';

/** Warns when cloud backup cannot save or restore data (env, schema, or storage). */
export function CloudBackupBanner() {
  const colors = useAppColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useTranslation();
  const { loaded, cloudBackupEnabled, supabaseHealth } = useAuth();

  if (!loaded || !supabaseHealth) return null;

  if (!cloudBackupEnabled) {
    if (!__DEV__) return null;
    return (
      <View style={styles.banner} accessibilityRole="alert">
        <Text style={styles.title}>{t('cloudBackup.offTitle')}</Text>
        <Text style={styles.body}>{t('cloudBackup.setupMessage')}</Text>
      </View>
    );
  }

  if (!supabaseHealth.reachable) {
    return (
      <View style={styles.banner} accessibilityRole="alert">
        <Text style={styles.title}>{t('cloudBackup.pausedTitle')}</Text>
        <Text style={styles.body}>
          {t('cloudBackup.pausedBody')}
          {__DEV__ ? `\n\n${t('cloudBackup.pausedDevNote')}` : ''}
        </Text>
      </View>
    );
  }

  if (!supabaseHealth.schemaReady) {
    const tables =
      supabaseHealth.missingTables.length > 0
        ? supabaseHealth.missingTables.join(', ')
        : 'database tables';
    return (
      <View style={[styles.banner, styles.bannerCritical]} accessibilityRole="alert">
        <Text style={styles.titleCritical}>{t('cloudBackup.schemaTitle')}</Text>
        <Text style={styles.bodyCritical}>
          {t('cloudBackup.schemaMessage', { tables })}
          {'\n\n'}
          {t('cloudBackup.schemaTail')}
        </Text>
      </View>
    );
  }

  if (!supabaseHealth.avatarsBucketReady) {
    return (
      <View style={styles.banner} accessibilityRole="alert">
        <Text style={styles.title}>{t('cloudBackup.avatarsTitle')}</Text>
        <Text style={styles.body}>{t('cloudBackup.avatarsBody')}</Text>
      </View>
    );
  }

  return null;
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  banner: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: c.warningBannerBackground,
    borderWidth: 1,
    borderColor: c.warningBannerBorder,
  },
  bannerCritical: {
    backgroundColor: c.criticalBannerBackground,
    borderColor: c.criticalBannerBorder,
  },
  title: {
    fontFamily: sfPro,
    fontWeight: weightSemibold,
    fontSize: 14,
    letterSpacing: letterTight,
    color: c.warningBannerTitle,
    marginBottom: 4,
  },
  titleCritical: {
    fontFamily: sfPro,
    fontWeight: weightSemibold,
    fontSize: 14,
    letterSpacing: letterTight,
    color: c.criticalBannerTitle,
    marginBottom: 4,
  },
  body: {
    fontFamily: sfPro,
    fontSize: 12,
    lineHeight: 17,
    color: c.warningBannerBody,
  },
  bodyCritical: {
    fontFamily: sfPro,
    fontSize: 12,
    lineHeight: 17,
    color: c.criticalBannerBody,
  },
});
