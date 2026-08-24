import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { floatingChromeBottom } from '@/constants/floating-chrome-inset';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useTranslation } from '@/contexts/locale-context';

type Props = {
  accent: string;
  addLabel: string;
  startDanceLabel: string;
  onAdd: () => void;
  onStartDance: () => void;
};

export function FabSpeedDial({ accent, addLabel, startDanceLabel, onAdd, onStartDance }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const bottom = floatingChromeBottom(insets.bottom);
  const [open, setOpen] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: open ? 220 : 160,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [open, progress]);

  const toggle = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOpen((v) => !v);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const handleAdd = useCallback(() => {
    close();
    onAdd();
  }, [close, onAdd]);

  const handleStartDance = useCallback(() => {
    close();
    onStartDance();
  }, [close, onStartDance]);

  const actionStyle = (offset: number) => ({
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [offset, 0],
        }),
      },
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.9, 1],
        }),
      },
    ],
  });

  return (
    <>
      {open ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel={t('fab.closeMenu')}
          onPress={close}
        />
      ) : null}

      <View style={[styles.container, { bottom }]} pointerEvents="box-none">
        <Animated.View
          style={actionStyle(24)}
          pointerEvents={open ? 'auto' : 'none'}
        >
          <TouchableOpacity
            style={[styles.action, { backgroundColor: accent }]}
            onPress={handleStartDance}
            accessibilityRole="button"
            accessibilityLabel={startDanceLabel}
            activeOpacity={0.85}
          >
            <Text style={styles.actionText} numberOfLines={1}>{t('common.start')}</Text>
            <Ionicons name="play" size={20} color="white" />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          style={[styles.actionSpacing, actionStyle(12)]}
          pointerEvents={open ? 'auto' : 'none'}
        >
          <TouchableOpacity
            style={[styles.action, { backgroundColor: accent }]}
            onPress={handleAdd}
            accessibilityRole="button"
            accessibilityLabel={addLabel}
            activeOpacity={0.85}
          >
            <Text style={styles.actionText} numberOfLines={1}>{t('fab.add')}</Text>
            <Ionicons name="pencil" size={22} color="white" />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          style={[styles.fab, { backgroundColor: accent }]}
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={open ? t('fab.closeMenu') : t('fab.add')}
          activeOpacity={0.9}
        >
          <View style={styles.toggleGlyph}>
            <View style={styles.glyphBar} />
            {open ? null : <View style={[styles.glyphBar, styles.glyphBarVertical]} />}
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 26,
    alignItems: 'flex-end',
  },
  action: {
    width: 148,
    height: 64,
    borderRadius: 32,
    paddingHorizontal: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  actionSpacing: {
    marginTop: 14,
    marginBottom: 18,
  },
  actionText: {
    fontFamily: sfPro,
    color: 'white',
    fontSize: 16,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleGlyph: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphBar: {
    position: 'absolute',
    width: 26,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'white',
  },
  glyphBarVertical: {
    width: 4,
    height: 26,
  },
});
