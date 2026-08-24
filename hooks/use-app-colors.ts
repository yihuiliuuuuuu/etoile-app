import { AppColors, type AppColorsPalette } from '@/constants/app-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useAppColors(): AppColorsPalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? AppColors.dark : AppColors.light;
}
