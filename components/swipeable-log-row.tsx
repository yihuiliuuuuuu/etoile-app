import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { GlassConfirmDialog } from '@/components/glass-confirm-dialog';
import { useTranslation } from '@/contexts/locale-context';

const ACTION_SLOT_WIDTH = 72;
const ACTION_SIZE = 52;

type Props = {
  children: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
  editLabel?: string;
  deleteTitle?: string;
  deleteConfirmLabel?: string;
};

export function SwipeableLogRow({
  children,
  onEdit,
  onDelete,
  editLabel,
  deleteTitle,
  deleteConfirmLabel,
}: Props) {
  const { t } = useTranslation();
  const resolvedEditLabel = editLabel ?? t('swipe.editEntry');
  const resolvedDeleteTitle = deleteTitle ?? t('swipe.deleteTitle');
  const resolvedDeleteConfirmLabel = deleteConfirmLabel ?? t('common.remove');
  const swipeRef = useRef<SwipeableMethods>(null);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const suppressPressRef = useRef(false);
  const isOpenRef = useRef(false);

  const close = useCallback(() => {
    swipeRef.current?.close();
  }, []);

  const markDrag = useCallback(() => {
    suppressPressRef.current = true;
  }, []);

  const handleOpen = useCallback(() => {
    isOpenRef.current = true;
  }, []);

  const handleClose = useCallback(() => {
    isOpenRef.current = false;
  }, []);

  const handleEdit = useCallback(() => {
    close();
    onEdit();
  }, [close, onEdit]);

  const handlePress = useCallback(() => {
    if (isOpenRef.current) {
      return;
    }
    if (suppressPressRef.current) {
      suppressPressRef.current = false;
      return;
    }
    handleEdit();
  }, [handleEdit]);

  const handleDelete = useCallback(() => {
    close();
    if (Platform.OS === 'android') {
      setDeleteDialogVisible(true);
      return;
    }

    Alert.alert(resolvedDeleteTitle, undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: resolvedDeleteConfirmLabel, style: 'destructive', onPress: onDelete },
    ]);
  }, [close, onDelete, resolvedDeleteConfirmLabel, resolvedDeleteTitle, t]);

  const confirmDelete = useCallback(() => {
    setDeleteDialogVisible(false);
    onDelete();
  }, [onDelete]);

  const cancelDelete = useCallback(() => {
    setDeleteDialogVisible(false);
  }, []);

  const renderRightActions = useCallback(
    () => (
      <View style={styles.actionSlot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('swipe.delete')}
          onPress={handleDelete}
          style={({ pressed }) => [styles.actionBtn, styles.deleteBtn, pressed && styles.pressed]}
        >
          <Ionicons name="trash-outline" size={22} color="#fff" />
        </Pressable>
      </View>
    ),
    [handleDelete, t],
  );

  return (
    <>
      <View style={styles.wrap}>
        <ReanimatedSwipeable
          ref={swipeRef}
          overshootRight={false}
          friction={2}
          rightThreshold={ACTION_SLOT_WIDTH / 2}
          onSwipeableOpenStartDrag={markDrag}
          onSwipeableOpen={handleOpen}
          onSwipeableClose={handleClose}
          renderRightActions={renderRightActions}
          containerStyle={styles.container}
          childrenContainerStyle={styles.childrenContainer}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={resolvedEditLabel}
            onPress={handlePress}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            {children}
          </Pressable>
        </ReanimatedSwipeable>
      </View>
      {Platform.OS === 'android' ? (
        <GlassConfirmDialog
          visible={deleteDialogVisible}
          title={resolvedDeleteTitle}
          cancelLabel={t('common.cancel')}
          confirmLabel={resolvedDeleteConfirmLabel}
          destructive
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 10,
    borderRadius: 22,
    overflow: 'hidden',
  },
  container: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  childrenContainer: {
    borderRadius: 22,
  },
  actionSlot: {
    width: ACTION_SLOT_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: '#e53935',
  },
  pressed: {
    opacity: 0.88,
  },
});
