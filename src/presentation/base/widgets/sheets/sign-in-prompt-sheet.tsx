import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { controlSizes, fontSizes, fontWeights, lineHeightFor, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface SignInPromptSheetProps {
  visible: boolean;
  onClose: () => void;
  onSignIn: () => void;
  /** Per-action copy, e.g. "Sign in to like this recipe." Falls back to a generic prompt. */
  message?: string | undefined;
  /** A second way on that needs no account (e.g. a guest on Profile can still play games): a text link under Sign In. */
  extra?: { label: string; onPress: () => void } | undefined;
}

/**
 * "Sign in to continue" CTA shown when a guest attempts a gated interaction
 * (like, save, comment, follow). Built on the generic {@link BottomSheet} — cancel is
 * handled by the sheet's own grabber (tap/drag) and backdrop tap, so this
 * only adds the message and a primary "Sign In" action.
 *
 * An optional `extra` adds a text link under the button, drawn like the login
 * screen's "Continue without an account" link.
 */
export const SignInPromptSheet = ({
  visible,
  onClose,
  onSignIn,
  message,
  extra,
}: SignInPromptSheetProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <BottomSheet visible={visible} title={t.signInPrompt.title} onClose={onClose}>
      <ThemedText variant="body" muted style={styles.message}>
        {message ?? t.signInPrompt.message}
      </ThemedText>
      <PrimaryButton label={t.signInPrompt.cta} onPress={onSignIn} />
      {extra !== undefined ? (
        <Pressable onPress={extra.onPress} style={styles.extraRow} accessibilityRole="button" accessibilityLabel={extra.label}>
          <ThemedText variant="body" style={[styles.extraLink, { color: colors.primary }]}>
            {extra.label}
          </ThemedText>
        </Pressable>
      ) : null}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  message: {
    marginBottom: spacing.lg,
    lineHeight: lineHeightFor(fontSizes.body),
  },
  extraRow: {
    alignSelf: 'center',
    marginTop: spacing.md,
    minHeight: controlSizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  extraLink: {
    fontWeight: fontWeights.semibold,
  },
});
