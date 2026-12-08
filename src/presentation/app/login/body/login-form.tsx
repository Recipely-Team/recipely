import { FailureReporter } from '@presentation/base/errors/failure-reporter';
import { useStore } from 'zustand';
import { useCallback, useRef, useState } from 'react';
import { StoreStatus } from '@application/store/store-status';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { AuthAutofill } from '@presentation/base/widgets/inputs/auth-autofill';
import { AuthTextField } from '@presentation/base/widgets/inputs/auth-text-field';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { authFormMessage } from '@presentation/base/errors/auth-form-message';
import type { Failure } from '@presentation/base/types';
import { FailureCode } from '@core/failure';
import { SocialAuthSection } from '@presentation/app/login/body/social-auth-section';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, fontWeights, controlSizes } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { CharConstants } from '@core/constants';
import { RoutePaths } from '@presentation/base/constants';
import { enterApp } from '@presentation/navigation/enter-app';
import { resolveRedirect } from '@presentation/navigation/resolve-redirect';
import { isBlank } from '@core/guards/type-guards';

/**
 * Login form (email / password) with inline error, forgot-password link, submit,
 * and the social/guest section. Owns the credentials state and the sign-in call;
 * the parent screen only chooses the surrounding layout.
 */
/** Crash-report contexts and the breadcrumb for the sign-in diagnostic (FailureReporter.reportDiagnostic). */
const LOGIN_EMAIL_CONTEXT = 'Login.signIn';
const LOGIN_SOCIAL_CONTEXT = 'Login.socialSignIn';
const LOGIN_SUBMIT_TRAIL = 'login: submitted';

export const LoginForm = (): React.JSX.Element => {
  const t = useTranslations();
  const router = useRouter();
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const colors = useTheme().colors;

  const { authStore } = useStores();
  const isLoading = useStore(authStore, (s) => s.state.status === StoreStatus.Loading);
  const signIn = useStore(authStore, (s) => s.signIn);
  const signInWithGoogle = useStore(authStore, (s) => s.signInWithGoogle);
  const signInWithApple = useStore(authStore, (s) => s.signInWithApple);

  const [email, setEmail] = useState(CharConstants.empty);
  const [password, setPassword] = useState(CharConstants.empty);
  // Page-scoped error: dies with the screen.
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  const passwordRef = useRef<TextInputInstance>(null);

  // Closing the provider sheet is an answer, not an error.
  const runSocial = useCallback(
    async (signInWith: () => Promise<Failure | null>) => {
      setErrorMessage(undefined);
      const failure = await signInWith();
      // Every refusal but a cancel is reported: the provider's code is the only diagnosis.
      if (failure && failure.code !== FailureCode.Cancelled) {
        FailureReporter.reportDiagnostic(failure, LOGIN_SOCIAL_CONTEXT);
        setErrorMessage(authFormMessage(t, failure, {}));
      }
    },
    [t],
  );

  const areFieldsEmpty = isBlank(email) || isBlank(password);

  const handleSignIn = useCallback(async () => {
    if (isBlank(email) || isBlank(password)) {
      return;
    }
    setErrorMessage(undefined);
    FailureReporter.trail(LOGIN_SUBMIT_TRAIL);
    const failure = await signIn(email, password);
    // "You're offline" on an online phone: send what the transport said.
    if (failure?.code === FailureCode.Network) FailureReporter.reportDiagnostic(failure, LOGIN_EMAIL_CONTEXT);
    if (failure) {
      setErrorMessage(
        authFormMessage(t, failure, {
          unauthorized: t.login.invalidCredentials,
          validation: t.login.invalidCredentials,
        }),
      );
    }
  }, [signIn, email, password, t]);

  return (
    <>
      <AuthTextField
        iconName="mail-outline"
        autofill={AuthAutofill.Email}
        placeholder={t.login.emailPlaceholder}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <AuthTextField
        ref={passwordRef}
        iconName="lock-closed-outline"
        autofill={AuthAutofill.Password}
        placeholder={t.login.passwordPlaceholder}
        value={password}
        onChangeText={setPassword}
        password
        returnKeyType="done"
        onSubmitEditing={() => { void handleSignIn(); }}
        containerStyle={styles.fieldSpacing}
      />

      {errorMessage ? (
        <View style={styles.error}>
          <FormBanner message={errorMessage} />
        </View>
      ) : null}

      <Pressable
        onPress={() => router.push(RoutePaths.forgotPassword)}
        style={styles.forgotRow}
        accessibilityRole="button"
        accessibilityLabel={t.login.forgotPassword}
      >
        <ThemedText variant="caption" style={[styles.forgotLabel, { color: colors.primary }]}>
          {t.login.forgot}
        </ThemedText>
      </Pressable>

      <View style={styles.submitRow}>
        <PrimaryButton
          label={t.login.signIn}
          onPress={() => { void handleSignIn(); }}
          loading={isLoading}
          disabled={areFieldsEmpty}
        />
      </View>

      <SocialAuthSection
        disabled={isLoading}
        onGoogle={() => { void runSocial(signInWithGoogle); }}
        onApple={() => { void runSocial(signInWithApple); }}
        onSignUp={() => router.push({ pathname: RoutePaths.register, params: { redirect: resolveRedirect(redirect) } })}
        onGuest={() => enterApp(router, RoutePaths.recipes)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  fieldSpacing: {
    marginTop: spacing.md,
  },
  error: {
    marginTop: spacing.md,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
    minHeight: controlSizes.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  forgotLabel: {
    fontWeight: fontWeights.semibold,
  },
  submitRow: {
    marginTop: spacing.lg,
  },
});
