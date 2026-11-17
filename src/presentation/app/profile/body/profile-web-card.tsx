import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { profileWebMetrics } from '@presentation/app/profile/model/profile-web-metrics';
import { useTranslations } from '@presentation/i18n';

export interface ProfileWebCardProps {
  onSignOut: () => void;
  children: React.ReactNode;
}

/**
 * The wide web Profile's left column: the identity card (Board · Profile, web).
 *
 * @remarks
 * - **One card, sticky.** It stays put under the header while the settings scroll.
 * - **The parts are the phone's.** Identity, stats, Edit profile and the chef,
 *   shopping and reminders rows keep their own 16 side margins; the card adds
 *   the rest of the prototype's 24 so nothing is drawn twice.
 * - **Sign out closes the card**, outlined in the danger colour; on the phone it
 *   stays in the Account section.
 */
export const ProfileWebCard = ({ onSignOut, children }: ProfileWebCardProps): React.JSX.Element => {
  const t = useTranslations();
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      {children}
      <Pressable
        onPress={onSignOut}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.signOut,
          { borderColor: colors.cardBorder, opacity: pressed ? opacities.pressedSubtle : opacities.full },
        ]}
      >
        <Ionicons name="log-out-outline" size={iconSizes.md} color={colors.danger} />
        <ThemedText style={[styles.signOutLabel, { color: colors.danger }]}>{t.settings.signOut}</ThemedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: profileWebMetrics.leftColumnWidth,
    borderWidth: borderWidths.hairline,
    borderRadius: profileWebMetrics.cardRadius,
    paddingVertical: profileWebMetrics.cardPaddingVertical,
    paddingHorizontal: spacing.sm,
    // react-native-web passes this through to CSS; native ignores it.
    position: 'sticky' as 'relative',
    top: profileWebMetrics.pageTop,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: profileWebMetrics.signOutHeight,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  signOutLabel: { fontWeight: fontWeights.semibold },
});
