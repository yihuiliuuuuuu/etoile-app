import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type Animated from 'react-native-reanimated';

import { BottomSheetScaffold } from '@/components/bottom-sheet-scaffold';
import { ProfileAvatar, profileAvatarBaseStyle } from '@/components/profile-avatar';
import { useBottomSheetAnimation } from '@/hooks/use-bottom-sheet-animation';
import type { AppColorsPalette } from '@/constants/app-colors';
import { CLASSES_ACCENT, PRACTICE_ACCENT } from '@/constants/tab-colors';
import { letterTight, sfPro, weightSemibold } from '@/constants/typography';
import { useAppColors } from '@/hooks/use-app-colors';
import { useTranslation } from '@/contexts/locale-context';

export type AuthSheetMode = 'signIn' | 'signUp';
export type AuthSheetVariant = 'classes' | 'practice';

type Props = {
  visible: boolean;
  mode: AuthSheetMode;
  variant: AuthSheetVariant;
  avatarUri: string | null;
  avatarRevision?: number;
  onPickAvatar: () => void;
  onClose: () => void;
  onModeChange: (mode: AuthSheetMode) => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onRequestPasswordReset: (email: string) => Promise<void>;
};

type PasswordFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  visible: boolean;
  onToggleVisible: () => void;
  onFocus?: () => void;
  textContentType: 'password' | 'newPassword';
  autoComplete: 'password' | 'password-new';
  styles: ReturnType<typeof createStyles>;
  placeholderColor: string;
  iconMuted: string;
};

function PasswordField({
  value,
  onChangeText,
  placeholder,
  visible,
  onToggleVisible,
  onFocus,
  textContentType,
  autoComplete,
  styles,
  placeholderColor,
  iconMuted,
}: PasswordFieldProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.passwordRow}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
        secureTextEntry={!visible}
        textContentType={textContentType}
        autoComplete={autoComplete}
        style={[styles.fieldInput, styles.passwordInput]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? t('auth.hidePassword') : t('auth.showPassword')}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggleVisible();
        }}
        style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}
        hitSlop={8}
      >
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={iconMuted} />
      </Pressable>
    </View>
  );
}

export function AuthBottomSheet({
  visible,
  mode,
  variant,
  avatarUri,
  avatarRevision = 0,
  onPickAvatar,
  onClose,
  onModeChange,
  onSignIn,
  onSignUp,
  onRequestPasswordReset,
}: Props) {
  const colors = useAppColors();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { translateY, closeAnimated, openAnimated, resetInstant, backdropAnimStyle, screenHeight } =
    useBottomSheetAnimation(onClose);

  const accent = variant === 'practice' ? PRACTICE_ACCENT : CLASSES_ACCENT;
  const textAccent = variant === 'classes' ? colors.classesAccentText : accent;
  const confirmLabel = mode === 'signIn' ? t('auth.signInConfirm') : t('auth.signUpConfirm');
  const footerPrefix =
    mode === 'signIn' ? t('auth.signInFooterPrefix') : t('auth.signUpFooterPrefix');
  const footerLink = mode === 'signIn' ? t('auth.signUpLink') : t('auth.signInLink');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const scrollRef = useRef<Animated.ScrollView>(null);

  const dismiss = useCallback(() => {
    Keyboard.dismiss();
    closeAnimated();
  }, [closeAnimated]);

  useEffect(() => {
    if (!visible) {
      resetInstant();
      return;
    }
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setSubmitting(false);
    setAuthError(null);
    setResetMessage(null);
    openAnimated();
  }, [visible, mode, openAnimated, resetInstant]);

  const scrollFocusedFieldIntoView = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  // On Android the sheet resizes to sit above the keyboard once it fully opens;
  // scroll to the end afterwards so the last fields (and "Forgot password?") clear it.
  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return;
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 240);
    });
    return () => sub.remove();
  }, [visible]);

  const passwordsMatch = confirmPassword === password;
  const canSubmit =
    email.trim().length > 0 &&
    password.length >= 6 &&
    (mode === 'signIn' || (passwordsMatch && confirmPassword.length >= 6));

  const onSubmit = useCallback(async () => {
    if (!canSubmit || submitting) return;
    if (mode === 'signUp' && !passwordsMatch) {
      setAuthError(t('auth.passwordsMismatch'));
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    try {
      if (mode === 'signUp') {
        await onSignUp(email, password);
      } else {
        await onSignIn(email, password);
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t('auth.genericError'));
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, submitting, mode, email, password, passwordsMatch, onSignIn, onSignUp, t]);

  const switchMode = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Keyboard.dismiss();
    setAuthError(null);
    setResetMessage(null);
    onModeChange(mode === 'signIn' ? 'signUp' : 'signIn');
  }, [mode, onModeChange]);

  const onForgotPassword = useCallback(async () => {
    setAuthError(null);
    setResetMessage(null);
    setSubmitting(true);
    try {
      await onRequestPasswordReset(email);
      setResetMessage(t('auth.resetSent'));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setResetMessage(null);
      setAuthError(err instanceof Error ? err.message : t('auth.resetFailed'));
    } finally {
      setSubmitting(false);
    }
  }, [email, onRequestPasswordReset, t]);

  return (
    <BottomSheetScaffold
      visible={visible}
      translateY={translateY}
      backdropAnimStyle={backdropAnimStyle}
      screenHeight={screenHeight}
      onClose={dismiss}
      onConfirm={() => void onSubmit()}
      confirmAccent={accent}
      confirmDisabled={!canSubmit || submitting}
      confirmLabel={confirmLabel}
      scrollRef={scrollRef}
    >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('auth.changePhoto')}
              onPress={onPickAvatar}
              style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}
            >
              <ProfileAvatar
                uri={avatarUri}
                revision={avatarRevision}
                size={112}
                style={profileAvatarBaseStyle.base}
              />
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={16} color={colors.textPrimary} />
              </View>
            </Pressable>

            <Text style={styles.title}>
              {mode === 'signIn' ? t('auth.signInTitle') : t('auth.signUpTitle')}
            </Text>
            <Text style={styles.subtitle}>
              {mode === 'signIn' ? t('auth.signInSubtitle') : t('auth.signUpSubtitle')}
            </Text>
            {authError ? <Text style={styles.authError}>{authError}</Text> : null}
            {resetMessage ? <Text style={styles.resetMessage}>{resetMessage}</Text> : null}

            <View style={styles.fieldCard}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={scrollFocusedFieldIntoView}
                placeholder={t('auth.email')}
                placeholderTextColor={colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                style={styles.fieldInput}
              />
              <View style={styles.fieldDivider} />
              <PasswordField
                value={password}
                onChangeText={setPassword}
                onFocus={scrollFocusedFieldIntoView}
                placeholder={t('auth.password')}
                visible={showPassword}
                onToggleVisible={() => setShowPassword((v) => !v)}
                textContentType={mode === 'signUp' ? 'newPassword' : 'password'}
                autoComplete={mode === 'signUp' ? 'password-new' : 'password'}
                styles={styles}
                placeholderColor={colors.placeholder}
                iconMuted={colors.iconMuted}
              />
              {mode === 'signUp' ? (
                <>
                  <View style={styles.fieldDivider} />
                  <PasswordField
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    onFocus={scrollFocusedFieldIntoView}
                    placeholder={t('auth.confirmPassword')}
                    visible={showConfirmPassword}
                    onToggleVisible={() => setShowConfirmPassword((v) => !v)}
                    textContentType="newPassword"
                    autoComplete="password-new"
                    styles={styles}
                    placeholderColor={colors.placeholder}
                    iconMuted={colors.iconMuted}
                  />
                </>
              ) : null}
            </View>

            {mode === 'signIn' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('auth.forgotPassword')}
                disabled={submitting}
                onPress={() => void onForgotPassword()}
                style={styles.forgotPress}
              >
                <Text style={[styles.forgotText, { color: textAccent }]}>{t('auth.forgotPassword')}</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={switchMode}
              style={styles.footerPress}
            >
              <Text style={styles.footerText}>
                {footerPrefix}
                <Text style={[styles.footerLink, { color: textAccent }]}>{footerLink}</Text>
              </Text>
            </Pressable>
    </BottomSheetScaffold>
  );
}

const createStyles = (c: AppColorsPalette) =>
  StyleSheet.create({
  avatarWrap: {
    alignSelf: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  cameraBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: c.screenBackground,
  },
  title: {
    fontFamily: sfPro,
    fontSize: 28,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: sfPro,
    fontSize: 16,
    fontWeight: weightSemibold,
    color: c.textTertiary,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 12,
  },
  authError: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.errorText,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  resetMessage: {
    fontFamily: sfPro,
    fontSize: 14,
    fontWeight: weightSemibold,
    color: c.messageText,
    letterSpacing: letterTight,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  forgotPress: {
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  forgotText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    letterSpacing: letterTight,
  },
  fieldCard: {
    backgroundColor: c.cardBackground,
    borderRadius: 24,
    paddingHorizontal: 18,
    marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    overflow: 'hidden',
  },
  fieldInput: {
    fontFamily: sfPro,
    fontSize: 17,
    fontWeight: weightSemibold,
    color: c.textPrimary,
    letterSpacing: letterTight,
    paddingVertical: 16,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.border,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
  },
  eyeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  footerPress: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  footerText: {
    fontFamily: sfPro,
    fontSize: 15,
    fontWeight: weightSemibold,
    color: c.textTertiary,
    letterSpacing: letterTight,
    textAlign: 'center',
  },
  footerLink: {
    fontWeight: weightSemibold,
  },
  pressed: {
    opacity: 0.88,
  },
});
