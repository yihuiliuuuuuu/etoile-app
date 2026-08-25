import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Matches hero header layout on classes/practice tabs. */
const HERO_HEADER_TOP = 84;
const AVATAR_SIZE = 58;
const AVATAR_RIGHT = 20;
const MENU_GAP = 2;

type MenuStrings = {
  changePhoto: string;
  signOut: string;
  signIn: string;
  switchLanguage: string;
  deleteAccount: string;
};

type Props = {
  visible: boolean;
  isSignedIn: boolean;
  strings: MenuStrings;
  onClose: () => void;
  onChangePhoto: () => void;
  onSignOut: () => void;
  onSwitchLanguage: () => void;
  onSignIn: () => void;
  onDeleteAccount: () => void;
};

type MenuAction = {
  key: string;
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

function MenuGlassShell({
  isDark,
  children,
}: {
  isDark: boolean;
  children: ReactNode;
}) {
  const shellBorder = isDark
    ? '#48484a'
    : // Android light mode sits on a white background, so a near-white border is
      // invisible — use a faint gray hairline to match the floating tab bar.
      Platform.OS === 'android'
      ? 'rgba(0, 0, 0, 0.06)'
      : 'rgba(255, 255, 255, 0.65)';
  const shellStyle = [styles.menuShell, { borderColor: shellBorder }];

  if (Platform.OS === 'ios') {
    const blurTint = isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight';
    return (
      <BlurView intensity={72} tint={blurTint} style={shellStyle}>
        {children}
      </BlurView>
    );
  }

  // Android: solid frosted fill instead of expo-blur's experimental
  // dimezisBlurView, which bleeds a full-screen tint over the app in Expo Go.
  const frostedBase = isDark ? 'rgba(28, 28, 30, 0.96)' : 'rgba(255, 255, 255, 0.96)';

  return <View style={[shellStyle, { backgroundColor: frostedBase }]}>{children}</View>;
}

export function ProfileAvatarMenu({
  visible,
  isSignedIn,
  strings,
  onClose,
  onChangePhoto,
  onSignOut,
  onSwitchLanguage,
  onSignIn,
  onDeleteAccount,
}: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const textColor = isDark ? '#f5f5f7' : '#111111';
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)';

  const actions: MenuAction[] = isSignedIn
    ? [
        { key: 'photo', label: strings.changePhoto, onPress: onChangePhoto },
        { key: 'language', label: strings.switchLanguage, onPress: onSwitchLanguage },
        { key: 'signOut', label: strings.signOut, onPress: onSignOut },
        {
          key: 'deleteAccount',
          label: strings.deleteAccount,
          onPress: onDeleteAccount,
          destructive: true,
        },
      ]
    : [
        { key: 'signIn', label: strings.signIn, onPress: onSignIn },
        { key: 'language', label: strings.switchLanguage, onPress: onSwitchLanguage },
      ];

  const runAction = (action: MenuAction) => {
    onClose();
    action.onPress();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Dismiss" />
        <View
          style={[
            styles.anchor,
            {
              top: HERO_HEADER_TOP + AVATAR_SIZE + MENU_GAP,
              right: AVATAR_RIGHT,
            },
          ]}
          pointerEvents="box-none"
        >
          <MenuGlassShell isDark={isDark}>
            {actions.map((action, index) => (
              <View key={action.key}>
                {index > 0 ? <View style={[styles.divider, { backgroundColor: dividerColor }]} /> : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => runAction(action)}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                >
                  <Text
                    style={[
                      styles.actionLabel,
                      { color: action.destructive ? '#ff3b30' : textColor },
                    ]}
                  >
                    {action.label}
                  </Text>
                </Pressable>
              </View>
            ))}
          </MenuGlassShell>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  anchor: {
    position: 'absolute',
    minWidth: 196,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
  },
  menuShell: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  action: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  actionLabel: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
    textAlign: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.72,
  },
});
