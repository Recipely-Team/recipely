import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { useRouter } from 'expo-router';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { RoutePaths } from '@presentation/base/constants';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useIsPremium } from '@presentation/base/hooks/subscriptions/use-is-premium';
import { useTranslations } from '@presentation/i18n';

/**
 * Profile's way to Premium, under Edit profile (Board · Profile, mobile).
 *
 * @remarks
 * - **Always there** (owner, 2026-11-17): Premium must be findable without
 *   first running into the AI limit — App Review could not find it otherwise.
 *   Shown on every platform, the wide web card included.
 * - **A subscriber sees it too**, with "Welcome to Premium" as the second line;
 *   it opens the same page, where they can restore or review their plan.
 */
export const ProfilePremiumRow = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const isPremium = useIsPremium();
  return (
    <Pressable
      onPress={() => router.push(RoutePaths.premium)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressed : opacities.full },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.chipBackground }]}>
        <Ionicons name="sparkles-outline" size={iconSizes.md} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.bold}>
          {t.premium.title}
        </SizedText>
        <SizedText size={fontSizes.small} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
          {isPremium ? t.premium.welcome : t.premium.subtitle}
        </SizedText>
      </View>
      <DirectionalIcon name="chevron-forward" size={iconSizes.md} color={colors.textSubtle} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: controlSizes.searchBar + spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
  },
  icon: {
    width: controlSizes.iconBtn,
    height: controlSizes.iconBtn,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero, gap: spacing.xxs },
});
