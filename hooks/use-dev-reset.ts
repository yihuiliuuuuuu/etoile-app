import { useTranslation } from '@/contexts/locale-context';
import { resetAppToFreshExperience } from '@/utils/reset-app-state';
import { Alert, DevSettings } from 'react-native';

/** Long-press tab title in development builds to replay onboarding → empty → sign-in. */
export function useDevReset() {
  const { t } = useTranslation();

  if (!__DEV__) {
    return { onLongPressTitle: undefined as undefined };
  }

  const onLongPressTitle = () => {
    Alert.alert(t('dev.resetTitle'), t('dev.resetBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('dev.reset'),
        style: 'destructive',
        onPress: () => {
          void resetAppToFreshExperience().then(() => DevSettings.reload());
        },
      },
    ]);
  };

  return { onLongPressTitle };
}
