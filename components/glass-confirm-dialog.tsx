import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useColorScheme } from '@/hooks/use-color-scheme';

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  cancelLabel: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

function DialogGlassShell({
  isDark,
  children,
}: {
  isDark: boolean;
  children: ReactNode;
}) {
  if (Platform.OS === 'ios') {
    const blurTint = isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight';
    return (
      <BlurView intensity={80} tint={blurTint} style={styles.shell}>
        {children}
      </BlurView>
    );
  }

  // Android: solid frosted fill instead of expo-blur's experimental
  // dimezisBlurView, which bleeds a full-screen tint over the app in Expo Go.
  const frostedBase = isDark ? 'rgba(28, 28, 30, 0.96)' : 'rgba(255, 255, 255, 0.96)';

  return <View style={[styles.shell, { backgroundColor: frostedBase }]}>{children}</View>;
}

export function GlassConfirmDialog({
  visible,
  title,
  message,
  cancelLabel,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const titleColor = isDark ? '#f5f5f7' : '#111111';
  const messageColor = isDark ? '#aeaeb2' : '#4a4a4a';
  const cancelTextColor = isDark ? '#f5f5f7' : '#111111';
  const confirmTextColor = destructive ? '#ff3b30' : isDark ? '#0a84ff' : '#007aff';
  const buttonBg = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.06)';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel={cancelLabel} />
        <View style={styles.center} pointerEvents="box-none">
          <DialogGlassShell isDark={isDark}>
            <Text style={[styles.title, { color: titleColor }, message ? styles.titleWithMessage : null]}>
              {title}
            </Text>
            {message ? (
              <Text style={[styles.message, { color: messageColor }]}>{message}</Text>
            ) : null}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: buttonBg },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.actionLabel, { color: cancelTextColor }]}>{cancelLabel}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onConfirm}
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: buttonBg },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.actionLabel, { color: confirmTextColor }]}>{confirmLabel}</Text>
              </Pressable>
            </View>
          </DialogGlassShell>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  center: {
    width: '100%',
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  shell: {
    width: '100%',
    maxWidth: 300,
    borderRadius: 22,
    overflow: 'hidden',
    paddingTop: 22,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 16,
  },
  title: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 18,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  titleWithMessage: {
    marginBottom: 8,
  },
  message: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: letterTight,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  actionLabel: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  pressed: {
    opacity: 0.72,
  },
});
