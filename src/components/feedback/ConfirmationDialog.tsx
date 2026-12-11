import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '../buttons/PrimaryButton';
import { SecondaryButton } from '../buttons/SecondaryButton';
import { MikoHeading } from '../typography/MikoHeading';
import { MikoText } from '../typography/MikoText';
import { useMikoTheme } from '@/theme';

export interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Accessible modal confirmation dialog for critical user actions.
 */
export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const { theme } = useMikoTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: theme.colors.overlayBackdrop }]}
        onPress={loading ? undefined : onCancel}
        accessibilityLabel="Dismiss confirmation dialog"
      >
        <Pressable
          onPress={() => {}}
          accessible
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[
            styles.dialog,
            theme.shadows.floating,
            {
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radii.xl,
              borderColor: theme.colors.borderSubtle,
              padding: theme.spacing.xl,
              gap: theme.spacing.md,
            },
          ]}
        >
          <MikoHeading level="h3">{title}</MikoHeading>
          <MikoText variant="bodySmall" tone="secondary">
            {message}
          </MikoText>
          <View style={styles.actions}>
            <SecondaryButton
              label={cancelLabel}
              onPress={onCancel}
              disabled={loading}
              style={styles.actionBtn}
            />
            <PrimaryButton
              label={confirmLabel}
              tone={destructive ? 'destructive' : 'default'}
              loading={loading}
              onPress={onConfirm}
              style={styles.actionBtn}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  actionBtn: {
    flex: 1,
  },
});
