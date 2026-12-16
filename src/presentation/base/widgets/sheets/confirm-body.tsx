import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, lineHeightFor, controlSizes, opacities } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface ConfirmBodyProps {
  message: string;
  confirmLabel: string;
  cancelLabel?: string | undefined;
  destructive?: boolean;
  loading?: boolean;
  error?: string | undefined;
  onConfirm: () => void;
  onCancel: () => void;
}

/** What a question sheet holds: the message, why the last try failed, Cancel and Confirm. Used alone when an open sheet turns into a question. */
export const ConfirmBody = ({
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmBodyProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const confirmBackground = destructive ? colors.dangerLight : colors.primary;
  const confirmLabelColor = destructive ? colors.danger : colors.primaryText;
  const dismissLabel = cancelLabel ?? t.common.cancel;

  return (
    <>
      <ThemedText variant="body" muted style={styles.message}>
        {message}
      </ThemedText>
      {error !== undefined ? (
        <ThemedText variant="caption" style={[styles.error, { color: colors.danger }]}>
          {error}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          onPress={onCancel}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel={dismissLabel}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.surface,
              opacity: pressed || loading ? opacities.pressedStrong : opacities.full,
            },
          ]}
        >
          <ThemedText variant="body" style={styles.buttonLabel}>
            {dismissLabel}
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={onConfirm}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel={confirmLabel}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: confirmBackground,
              opacity: pressed || loading ? opacities.pressedStrong : opacities.full,
            },
          ]}
        >
          <ThemedText variant="body" style={[styles.buttonLabel, { color: confirmLabelColor }]}>
            {loading ? t.common.loading : confirmLabel}
          </ThemedText>
        </Pressable>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  message: {
    marginBottom: spacing.lg,
    lineHeight: lineHeightFor(fontSizes.body),
  },
  error: {
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: ValueConstants.one,
    minHeight: controlSizes.button,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontWeight: fontWeights.semibold,
  },
});
