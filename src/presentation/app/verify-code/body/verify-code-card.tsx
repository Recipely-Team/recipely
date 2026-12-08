import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import { StyleSheet, View } from 'react-native';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { RoutePaths } from '@presentation/base/constants';
import { useStores } from '@presentation/bootstrap/use-stores';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { authFormMessage } from '@presentation/base/errors/auth-form-message';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, controlSizes, borderWidths } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { computeRemaining, formatCountdown, SECOND_MS } from '@presentation/app/verify-code/model/countdown';
import { CharConstants, RegexConstants, ValueConstants } from '@core/constants';

const CODE_LENGTH = 6;

export interface VerifyCodeCardProps {
  email: string;
  initialExpiresAt: string;
}

/**
 * OTP entry card: code input, verify button, expiry countdown, and resend.
 * Owns the code/countdown state and the verify/resend calls; resend is locked
 * until the current code expires. The parent chooses the surrounding layout.
 *
 * @remarks
 * - **The lock is the server's, not ours.** `POST /auth/register/resend` emails
 *   nothing while the code (3 min) is still valid and answers with the same
 *   expiry, so a shorter client cooldown would say "a new code is on its way"
 *   when none was sent. The wait is covered instead by a "check spam" hint and
 *   the "Use a different email" link.
 */
export const VerifyCodeCard = ({ email, initialExpiresAt }: VerifyCodeCardProps): React.JSX.Element => {
  const t = useTranslations();
  const goBack = useGoBackOrHome(RoutePaths.login);
  const colors = useTheme().colors;

  const { authStore } = useStores();
  const isLoading = useStore(authStore, (s) => s.state.status === StoreStatus.Loading);
  const verifyRegistration = useStore(authStore, (s) => s.verifyRegistration);
  const resendRegistrationCode = useStore(authStore, (s) => s.resendRegistrationCode);

  const [code, setCode] = useState(CharConstants.empty);
  const [isFocused, setFocused] = useState(false);
  const [localError, setLocalError] = useState<string | undefined>(undefined);
  const [isResending, setResending] = useState(false);
  const [wasResent, setResent] = useState(false);
  // Absolute expiry, so the countdown survives re-renders and backgrounding.
  const [expiresAt, setExpiresAt] = useState(initialExpiresAt);
  // Tagged with the expiry it counts toward: a resent code restarts the count in the same render.
  const [countdown, setCountdown] = useState(() => ({ expiresAt, remaining: computeRemaining(expiresAt) }));
  if (countdown.expiresAt !== expiresAt) setCountdown({ expiresAt, remaining: computeRemaining(expiresAt) });
  const { remaining } = countdown;

  useEffect(() => {
    if (expiresAt.length === ValueConstants.zero) return;
    const id = setInterval(() => setCountdown({ expiresAt, remaining: computeRemaining(expiresAt) }), SECOND_MS);
    return () => clearInterval(id);
  }, [expiresAt]);

  const isCodeValid = code.length === CODE_LENGTH && RegexConstants.digitsOnly.test(code);
  const errorMessage = localError;

  const handleVerify = useCallback(async () => {
    // The keyboard's Done and the button both submit; a second send while one is in flight would race it.
    if (isLoading) return;
    if (!isCodeValid) {
      setLocalError(t.verify.errorCode);
      return;
    }
    setLocalError(undefined);
    const failure = await verifyRegistration(email, code);
    if (failure) {
      setLocalError(
        authFormMessage(t, failure, {
          unauthorized: t.verify.invalidCode,
          validation: t.verify.invalidCode,
          not_found: t.verify.invalidCode,
        }),
      );
    }
  }, [isLoading, isCodeValid, verifyRegistration, email, code, t]);

  // Resend is locked until the current code expires.
  const canResend = remaining <= ValueConstants.zero && !isResending;

  const handleResend = useCallback(async () => {
    if (remaining > ValueConstants.zero || isResending) return;
    setResending(true);
    setResent(false);
    setLocalError(undefined);
    const result = await resendRegistrationCode(email);
    setResending(false);
    if (result.ok) {
      setResent(true);
      setExpiresAt(result.value.expiresAt);
    } else {
      setLocalError(authFormMessage(t, result.failure, {}));
    }
  }, [remaining, isResending, resendRegistrationCode, email, t]);

  return (
    <>
      <ReadableTextInput
        style={[
          styles.codeInput,
          {
            backgroundColor: colors.inputBackground,
            color: colors.text,
            borderColor: isFocused ? colors.inputBorderFocused : colors.inputBorder,
          },
        ]}
        placeholder={t.verify.codePlaceholder}
        placeholderTextColor={colors.textMuted}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, CharConstants.empty).slice(ValueConstants.zero, CODE_LENGTH))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={CODE_LENGTH}
        returnKeyType="done"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={() => { void handleVerify(); }}
        accessibilityLabel={t.verify.codePlaceholder}
      />

      {errorMessage !== undefined ? (
        <View style={styles.error}>
          <FormBanner message={errorMessage} />
        </View>
      ) : null}

      {wasResent ? (
        <ThemedText variant="caption" style={[styles.notice, { color: colors.success }]}>
          {t.verify.resent}
        </ThemedText>
      ) : null}

      <View style={styles.buttonRow}>
        <PrimaryButton
          label={isLoading ? t.verify.verifying : t.verify.verify}
          onPress={() => { void handleVerify(); }}
          loading={isLoading}
          disabled={!isCodeValid || isLoading}
        />
      </View>

      <View style={styles.expiryRow}>
        {remaining > ValueConstants.zero ? (
          <ThemedText variant="caption" muted>
            {t.verify.expiresIn} {formatCountdown(remaining)}
          </ThemedText>
        ) : (
          <ThemedText variant="caption" style={{ color: colors.danger }}>
            {t.verify.expired}
          </ThemedText>
        )}
      </View>

      <View style={styles.resendRow}>
        <ThemedText variant="caption" muted>
          {t.verify.noCode}
        </ThemedText>
        <Pressable
          onPress={() => { void handleResend(); }}
          disabled={!canResend}
          accessibilityRole="button"
          accessibilityLabel={t.verify.resend}
        >
          <ThemedText
            variant="caption"
            style={{ color: canResend ? colors.primary : colors.textMuted, fontWeight: fontWeights.semibold }}
          >
            {t.verify.resend}
          </ThemedText>
        </Pressable>
      </View>

      <ThemedText variant="caption" muted style={styles.notice}>
        {t.verify.checkSpam}
      </ThemedText>

      <Pressable
        onPress={goBack}
        style={styles.textLink}
        accessibilityRole="button"
        accessibilityLabel={t.verify.changeEmail}
      >
        <ThemedText variant="caption" style={{ color: colors.primary, fontWeight: fontWeights.semibold }}>
          {t.verify.changeEmail}
        </ThemedText>
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  codeInput: {
    minHeight: controlSizes.input,
    borderWidth: borderWidths.thin,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    fontSize: fontSizes.subtitle,
    textAlign: 'center',
    letterSpacing: spacing.sm,
  },
  error: {
    marginTop: spacing.md,
  },
  notice: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  buttonRow: {
    marginTop: spacing.lg,
  },
  expiryRow: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  textLink: {
    alignSelf: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.xs,
  },
});
