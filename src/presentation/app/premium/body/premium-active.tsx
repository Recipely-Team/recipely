import { Linking, Platform, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { useLocale, useTranslations } from '@presentation/i18n';
import { PaywallMetrics } from '@presentation/app/premium/model/paywall-metrics';
import { SubscriptionManagementUrls } from '@presentation/app/premium/model/subscription-management-urls';
import { PaywallBenefits } from '@presentation/app/premium/body/paywall-benefits';

export interface PremiumActiveProps {
  /** ISO 8601 end of the paid period, or null when the store gave none. */
  expiresAt: string | null;
  onDone: () => void;
}

const manageUrl = Platform.OS === 'ios' ? SubscriptionManagementUrls.apple : SubscriptionManagementUrls.google;

/**
 * The premium page for a subscriber: a clear "You're Premium", until when, what it
 * includes, and where to manage the plan.
 *
 * @remarks
 * - **Shown right after a purchase or restore**, instead of closing the page, so
 *   the buyer sees it worked (owner, 2026-11-21: "I should see that it's successful").
 * - **Managing is the store's own page**; the app never cancels for the user.
 */
export const PremiumActive = ({ expiresAt, onDone }: PremiumActiveProps): React.JSX.Element => {
  const t = useTranslations();
  const locale = useLocale();
  const colors = useTheme().colors;
  const until = expiresAt === null ? null : new Date(expiresAt).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <View style={styles.root}>
      <View style={styles.hero} accessibilityLiveRegion="polite">
        <View style={[styles.tile, { backgroundColor: colors.success }]}>
          <Ionicons name="checkmark" size={PaywallMetrics.iconGlyph} color={colors.primaryText} />
        </View>
        <ThemedText variant="headline" style={styles.title} accessibilityRole="header">
          {t.premium.activeTitle}
        </ThemedText>
        {until === null ? null : (
          <ThemedText variant="body" style={[styles.center, { color: colors.textSubtle }]}>
            {t.premium.activeUntil.replace('{date}', until)}
          </ThemedText>
        )}
      </View>
      <PaywallBenefits benefits={[t.premium.benefitUnlimitedAi, t.premium.benefitNoAds, t.premium.benefitWardrobe]} />
      <View style={styles.bottom}>
        <PrimaryButton label={t.premium.done} onPress={onDone} />
        <Pressable onPress={() => void Linking.openURL(manageUrl).catch(() => undefined)} accessibilityRole="link" style={styles.link}>
          <ThemedText variant="body" style={[styles.linkText, { color: colors.primary }]}>
            {t.premium.manage}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing.xl },
  hero: { alignItems: 'center', gap: spacing.sm },
  tile: { width: PaywallMetrics.iconTile, height: PaywallMetrics.iconTile, borderRadius: radii.round, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: fontWeights.heavy, textAlign: 'center' },
  center: { textAlign: 'center' },
  bottom: { marginTop: 'auto', gap: spacing.sm },
  link: { minHeight: controlSizes.settingsRow, justifyContent: 'center', alignItems: 'center' },
  linkText: { fontWeight: fontWeights.semibold },
});
