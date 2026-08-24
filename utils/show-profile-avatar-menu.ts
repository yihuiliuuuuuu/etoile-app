import { ActionSheetIOS, Alert, Platform } from 'react-native';

type MenuStrings = {
  title: string;
  changePhoto: string;
  signOut: string;
  signIn: string;
  switchLanguage: string;
  cancel: string;
  signOutTitle: string;
  signOutBody: string;
  deleteAccount: string;
  deleteAccountTitle: string;
  deleteAccountBody: string;
};

type Options = {
  strings: MenuStrings;
  isSignedIn: boolean;
  onChangePhoto: () => void;
  onSignOut: () => void;
  onSwitchLanguage: () => void;
  onSignIn: () => void;
  onDeleteAccount: () => void;
};

function confirmSignOut(strings: MenuStrings, onSignOut: () => void) {
  Alert.alert(strings.signOutTitle, strings.signOutBody, [
    { text: strings.cancel, style: 'cancel' },
    { text: strings.signOut, style: 'destructive', onPress: onSignOut },
  ]);
}

function confirmDeleteAccount(strings: MenuStrings, onDeleteAccount: () => void) {
  Alert.alert(strings.deleteAccountTitle, strings.deleteAccountBody, [
    { text: strings.cancel, style: 'cancel' },
    { text: strings.deleteAccount, style: 'destructive', onPress: onDeleteAccount },
  ]);
}

/** iOS native action sheet — Android uses `ProfileAvatarMenu` instead. */
export function showProfileAvatarMenu({
  strings,
  isSignedIn,
  onChangePhoto,
  onSignOut,
  onSwitchLanguage,
  onSignIn,
  onDeleteAccount,
}: Options) {
  if (Platform.OS !== 'ios') return;

  if (isSignedIn) {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: [
          strings.changePhoto,
          strings.switchLanguage,
          strings.signOut,
          strings.deleteAccount,
          strings.cancel,
        ],
        cancelButtonIndex: 4,
        destructiveButtonIndex: 3,
      },
      (index) => {
        if (index === 0) onChangePhoto();
        if (index === 1) onSwitchLanguage();
        if (index === 2) confirmSignOut(strings, onSignOut);
        if (index === 3) confirmDeleteAccount(strings, onDeleteAccount);
      },
    );
    return;
  }

  ActionSheetIOS.showActionSheetWithOptions(
    {
      options: [strings.signIn, strings.switchLanguage, strings.cancel],
      cancelButtonIndex: 2,
    },
    (index) => {
      if (index === 0) onSignIn();
      if (index === 1) onSwitchLanguage();
    },
  );
}
