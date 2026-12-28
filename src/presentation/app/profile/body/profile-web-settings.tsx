import { Linking, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ThemeIdType } from '@presentation/base/theme/context/theme-id';
import type { ThemePreference } from '@presentation/base/theme/context/theme-preference';
import { profileWebMetrics } from '@presentation/app/profile/model/profile-web-metrics';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SettingsRow } from '@presentation/base/widgets/settings/settings-row';
import { ThemeToggle } from '@presentation/base/widgets/settings/theme-toggle';
import { ThemeGrid } from '@presentation/base/widgets/settings/theme-grid';
import { LanguageSelector } from '@presentation/base/widgets/settings/language-selector';
import { SettingsNotificationsSection } from '@presentation/base/widgets/settings/settings-notifications-section';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, opacities, fontWeights, iconSizes, letterSpacings, radii, spacing } from '@presentation/base/theme';
import { appVersion } from '@presentation/base/utils/app-version';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from '@infrastructure/constants/api/api-hosts';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface ProfileWebSettingsProps {
  language: string;
  onSetLanguage: (language: string) => void;
  preference: ThemePreference;
  onSetPreference: (preference: ThemePreference) => void;
  themeId: ThemeIdType;
  onSetThemeId: (themeId: ThemeIdType) => void;
  onSendFeedback: () => void;
  onOpenHousehold: () => void;
  onOpenDiet: () => void;
  onOpenBlocked: () => void;
  onDeleteAccount: () => void;
}

/**
 * The wide web Profile's right column: settings as headed cards (Board · Profile, web).
 *
 * @remarks
 * - **As the prototype draws it**: an Appearance card (mode and language on the
 *   right of their labels, the theme grid under its own label) and a Help &
 *   Feedback card with its button beside the copy.
 * - **More than the prototype draws.** Reminders, Delete account, Version,
 *   Privacy and Terms have no place in the design; they keep their own cards
 *   below so the wide page loses nothing the phone has.
 * - **Sign out is not here**: on the wide page it is the identity card's last button.
 */
export const ProfileWebSettings = ({
  language,
  onSetLanguage,
  preference,
  onSetPreference,
  themeId,
  onSetThemeId,
  onSendFeedback,
  onOpenHousehold,
  onOpenDiet,
  onOpenBlocked,
  onDeleteAccount,
}: ProfileWebSettingsProps): React.JSX.Element => {
  const t = useTranslations();
  const { colors } = useTheme();
  const card = [styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }];

  return (
    <View>
      <ThemedText style={[styles.heading, styles.firstHeading]}>{t.settings.appearance}</ThemedText>
      <View style={[card, styles.appearance]}>
        <View style={styles.inlineRow}>
          <ThemedText style={styles.rowLabel}>{t.settings.mode}</ThemedText>
          <View style={styles.modeControl}>
            <ThemeToggle value={preference} onChange={onSetPreference} />
          </View>
        </View>
        <View style={styles.inlineRow}>
          <ThemedText style={styles.rowLabel}>{t.settings.language}</ThemedText>
          <LanguageSelector value={language} onChange={onSetLanguage} />
        </View>
        <View>
          <ThemedText style={[styles.rowLabel, styles.themeLabel]}>{t.settings.chooseTheme}</ThemedText>
          <ThemeGrid selectedThemeId={themeId} onSelect={onSetThemeId} />
        </View>
      </View>

      <SettingsNotificationsSection />

      <ThemedText style={styles.heading}>{t.support.section}</ThemedText>
      <View style={[card, styles.inlineRow]}>
        <ThemedText variant="body" muted style={styles.helpCopy}>
          {t.support.subtitle}
        </ThemedText>
        <Pressable
          onPress={onSendFeedback}
          accessibilityRole="button"
          style={({ pressed }) => [styles.helpButton, { backgroundColor: colors.primary, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
        >
          <Ionicons name="help-buoy-outline" size={iconSizes.md} color={colors.primaryText} />
          <ThemedText style={[styles.helpLabel, { color: colors.primaryText }]}>{t.support.sendFeedback}</ThemedText>
        </Pressable>
      </View>

      <ThemedText style={styles.heading}>{t.settings.account}</ThemedText>
      <View style={[card, styles.listCard]}>
        <SettingsRow icon="people-outline" label={t.household.title} onPress={onOpenHousehold} />
        <SettingsRow icon="nutrition-outline" label={t.diet.title} onPress={onOpenDiet} />
        <SettingsRow icon="person-remove-outline" label={t.blocks.title} onPress={onOpenBlocked} />
        <SettingsRow icon="trash-outline" label={t.settings.deleteAccount} destructive onPress={onDeleteAccount} />
      </View>

      <ThemedText style={styles.heading}>{t.settings.about}</ThemedText>
      <View style={[card, styles.listCard]}>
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
        <SettingsRow icon="shield-checkmark-outline" label={t.settings.privacyPolicy} onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)} />
        <SettingsRow icon="document-text-outline" label={t.settings.termsOfUse} onPress={() => void Linking.openURL(TERMS_OF_USE_URL)} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  heading: {
    fontSize: fontSizes.subheading,
    fontWeight: fontWeights.heavy,
    letterSpacing: letterSpacings.tight,
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  firstHeading: { marginTop: ValueConstants.zero },
  card: {
    borderWidth: borderWidths.hairline,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  appearance: { gap: spacing.lg },
  // A list of rows draws its own padding.
  listCard: { paddingVertical: ValueConstants.zero, paddingHorizontal: ValueConstants.zero, overflow: 'hidden' },
  inlineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  rowLabel: { fontWeight: fontWeights.semibold },
  modeControl: { minWidth: profileWebMetrics.modeControlMinWidth, flexShrink: ValueConstants.one },
  themeLabel: { marginBottom: spacing.md },
  helpCopy: { flex: ValueConstants.one, minWidth: profileWebMetrics.helpCopyMinWidth },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: profileWebMetrics.helpButtonHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
  },
  helpLabel: { fontWeight: fontWeights.bold },
});
