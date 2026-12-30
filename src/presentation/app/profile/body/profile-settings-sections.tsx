import { useState } from 'react';
import { useRouter } from 'expo-router';
import { RoutePaths } from '@presentation/base/constants';
import { useDeleteAccount } from '@presentation/base/hooks/auth/use-delete-account';
import { isWeb } from '@infrastructure/constants/platform';
import { StyleSheet, View, Linking } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SectionHeader } from '@presentation/base/widgets/text/section-header';
import { SettingsRow } from '@presentation/base/widgets/settings/settings-row';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { ThemeToggle } from '@presentation/base/widgets/settings/theme-toggle';
import { ThemeGrid } from '@presentation/base/widgets/settings/theme-grid';
import { SettingsNotificationsSection } from '@presentation/base/widgets/settings/settings-notifications-section';
import { LanguageSelector } from '@presentation/base/widgets/settings/language-selector';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, iconSizes, controlSizes } from '@presentation/base/theme';
import { useLocale, setLocale, useTranslations } from '@presentation/i18n';

import { FeedbackSheet } from '@presentation/app/profile/sheets/feedback-sheet';
import { WebFeedbackModal } from '@presentation/app/profile/sheets/web-feedback-modal';
import { appVersion } from '@presentation/base/utils/app-version';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from '@infrastructure/constants/api/api-hosts';
import { ValueConstants } from '@core/constants';
import { useAssistantSettingsActions } from '@presentation/app/profile/hooks/use-assistant-settings-actions';
import type { useSignOutFlow } from '@presentation/app/profile/hooks/use-sign-out-flow';
import { ProfileWebSettings } from '@presentation/app/profile/body/profile-web-settings';

export interface ProfileSettingsSectionsProps {
  /** The page's sign-out flow, shared with the wide page's identity card. */
  signOut: ReturnType<typeof useSignOutFlow>;
  /** The wide web page's right column instead of the phone's sections. */
  isWide: boolean;
}

/**
 * The settings Profile shows under the identity block: appearance, reminders,
 * account, support and about.
 *
 * @remarks
 * - **Reminders live here too.** `/settings` is linked from nowhere, and this
 *   copy of the list had no reminders switch — a user who accepted the feed's
 *   reminders offer had no way to turn them off again.
 * - **Two bodies, one set of sheets.** The wide web page draws its own right
 *   column ({@link ProfileWebSettings}); the feedback, sign-out and delete
 *   sheets stay here so both bodies open the same ones.
 */
export const ProfileSettingsSections = ({ signOut, isWide }: ProfileSettingsSectionsProps): React.JSX.Element => {
  const t = useTranslations();
  const { themeId, preference, setThemeId, setPreference, colors } = useTheme();

  const language = useLocale() as 'en' | 'tr';
  const router = useRouter();
  const openDiet = (): void => router.push(RoutePaths.diet);
  const openHousehold = (): void => router.push(RoutePaths.household);
  const openBlocked = (): void => router.push(RoutePaths.blocked);
  const [isFeedbackOpen, setFeedbackOpen] = useState(false);
  const deleteAccountFlow = useDeleteAccount();

  // The voice assistant's settings words live here since /settings became a redirect to Profile.
  useAssistantSettingsActions({
    language,
    preference,
    themeId,
    onSetLanguage: setLocale,
    onSetThemePreference: setPreference,
    onSetThemeId: setThemeId,
    onRequestSignOut: signOut.open,
  });

  return (
    <View>
      {isWide ? (
        <ProfileWebSettings
          language={language}
          onSetLanguage={setLocale}
          preference={preference}
          onSetPreference={setPreference}
          themeId={themeId}
          onSetThemeId={setThemeId}
          onSendFeedback={() => setFeedbackOpen(true)}
          onOpenHousehold={openHousehold}
          onOpenDiet={openDiet}
          onOpenBlocked={openBlocked}
          onDeleteAccount={deleteAccountFlow.open}
        />
      ) : (
        <View>
          <SectionHeader title={t.settings.appearance} />
          <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
            <View style={styles.stackedRow}>
              <View style={styles.stackedHeader}>
                <Ionicons name="contrast-outline" size={iconSizes.xl} color={colors.primary} />
                <ThemedText variant="body" style={styles.stackedLabel}>
                  {t.settings.mode}
                </ThemedText>
              </View>
              <ThemeToggle value={preference} onChange={setPreference} />
            </View>
            <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
            <SettingsRow
              icon="language-outline"
              label={t.settings.language}
              rightElement={<LanguageSelector value={language} onChange={setLocale} />}
            />
          </View>

          <SectionHeader title={t.settings.themePalette} />
          <ThemeGrid selectedThemeId={themeId} onSelect={setThemeId} />

          <SettingsNotificationsSection />

          <SectionHeader title={t.settings.account} />
          <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
            <SettingsRow icon="people-outline" label={t.household.title} onPress={openHousehold} />
            <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
            <SettingsRow icon="nutrition-outline" label={t.diet.title} onPress={openDiet} />
            <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
            <SettingsRow
              icon="person-remove-outline"
              label={t.blocks.title}
              onPress={openBlocked}
            />
            <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
            <SettingsRow
              icon="log-out-outline"
              label={t.settings.signOut}
              destructive
              onPress={signOut.open}
            />
            <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
            <SettingsRow
              icon="trash-outline"
              label={t.settings.deleteAccount}
              destructive
              onPress={deleteAccountFlow.open}
            />
          </View>

          <SectionHeader title={t.support.section} />
          <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
            <SettingsRow
              icon="help-buoy-outline"
              label={t.support.sendFeedback}
              onPress={() => setFeedbackOpen(true)}
            />
          </View>

          <SectionHeader title={t.settings.about} />
          <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
            <SettingsRow
              icon="information-circle-outline"
              label={t.settings.version}
              rightElement={
                <ThemedText variant="body" muted>
                  {appVersion}
                </ThemedText>
              }
              showChevron={false}
            />
            <SettingsRow
              icon="shield-checkmark-outline"
              label={t.settings.privacyPolicy}
              onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
            />
            <SettingsRow
              icon="document-text-outline"
              label={t.settings.termsOfUse}
              onPress={() => void Linking.openURL(TERMS_OF_USE_URL)}
            />
          </View>
        </View>
      )}

      {isWeb() ? (
        <WebFeedbackModal visible={isFeedbackOpen} onClose={() => setFeedbackOpen(false)} />
      ) : (
        <FeedbackSheet visible={isFeedbackOpen} onClose={() => setFeedbackOpen(false)} />
      )}
      {/* Signing out is one tap away from a destructive-looking row and drops
          the session; it asks first, like account deletion does. */}
      <ConfirmSheet
        visible={signOut.isVisible}
        title={t.settings.signOut}
        message={t.settings.signOutConfirm}
        confirmLabel={t.settings.signOut}
        destructive
        onConfirm={() => void signOut.confirm()}
        onClose={signOut.close}
      />
      <ConfirmSheet
        visible={deleteAccountFlow.visible}
        title={t.settings.deleteAccountConfirmTitle}
        message={t.settings.deleteAccountConfirmMessage}
        confirmLabel={t.settings.deleteAccount}
        destructive
        loading={deleteAccountFlow.deleting}
        error={deleteAccountFlow.error}
        onConfirm={() => void deleteAccountFlow.confirm()}
        onClose={deleteAccountFlow.close}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  group: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    marginHorizontal: spacing.lg,
  },
  stackedRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  stackedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stackedLabel: {
    flex: ValueConstants.one,
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    marginStart: controlSizes.searchBar + spacing.sm2,
  },
});
