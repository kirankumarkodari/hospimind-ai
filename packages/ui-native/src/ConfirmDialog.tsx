import type { ReactNode } from 'react';
import { Modal, Text, View } from 'react-native';
import { Button } from './Button';

export interface ConfirmDialogProps {
  open: boolean;
  /** The question, e.g. "Approve 3 requests?". */
  title: string;
  /** What will happen, in a sentence or two. Text only. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** Cancel button, or the phone's own back button. */
  onCancel: () => void;
}

/** Asks before an action that cannot be undone. It covers the whole screen, so nothing behind it reacts. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { open, title, children, confirmLabel, cancelLabel, onConfirm, onCancel } = props;
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View className="flex-1 justify-center bg-surface-sidebar/75 p-6">
        <View accessibilityViewIsModal className="rounded-xl border border-line-strong bg-surface-raised p-5">
          <Text accessibilityRole="header" className="font-display text-lg text-ink-primary">
            {title}
          </Text>
          <Text className="mt-2 font-sans text-sm leading-5 text-ink-secondary">{children}</Text>
          <View className="mt-5 flex-row gap-2">
            <Button className="flex-1" onPress={onCancel}>
              {cancelLabel}
            </Button>
            <Button className="flex-1" variant="urgent" onPress={onConfirm}>
              {confirmLabel}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}
