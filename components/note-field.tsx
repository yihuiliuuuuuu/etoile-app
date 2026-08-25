import { useMemo } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { AppColorsPalette } from '@/constants/app-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';
import { useAppColors } from '@/hooks/use-app-colors';

const MAX_NOTE_LENGTH = 1000;

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
};

export function NoteField({ value, onChangeText, onFocus }: Props) {
  const colors = useAppColors();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>{t('common.note')}</Text>
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          placeholder={t('common.addReflection')}
          placeholderTextColor={colors.placeholder}
          multiline
          textAlignVertical="top"
          maxLength={MAX_NOTE_LENGTH}
        />
      </View>
    </View>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 8,
    },
    sectionTitle: {
      fontFamily: sfPro,
      fontSize: 17,
      fontWeight: weightSemibold,
      color: c.textPrimary,
      letterSpacing: letterTight,
      marginBottom: 12,
    },
    card: {
      backgroundColor: c.cardBackground,
      borderRadius: 24,
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    input: {
      fontFamily: sfPro,
      fontSize: 16,
      fontWeight: weightSemibold,
      color: c.textPrimary,
      letterSpacing: letterTight,
      minHeight: 96,
      paddingTop: 2,
    },
  });
