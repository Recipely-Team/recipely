import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { RoutePaths } from '@presentation/base/constants';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { useChefLook } from '@presentation/base/hooks/chef/use-chef-look';

/** Profile's way into the chef's wardrobe, showing the chef as it is dressed now (Board · Chef, profile row). */
export const ProfileChefRow = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const look = useChefLook();
  return (
    <Pressable
      onPress={() => router.push(RoutePaths.chef)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressed : opacities.full },
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: colors.primaryLight }]}>
        <ChefAvatar size={controlSizes.iconBtn} look={look} isAnimated={false} />
      </View>
      <View style={styles.text}>
        <SizedText size={fontSizes.medium} weight={fontWeights.bold}>
          {t.chef.rowTitle}
        </SizedText>
        <SizedText size={fontSizes.small} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
          {t.chef.rowSubtitle}
        </SizedText>
      </View>
      <DirectionalIcon name="chevron-forward" size={iconSizes.md} color={colors.textMuted} />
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
  avatar: {
    width: controlSizes.iconBtn,
    height: controlSizes.iconBtn,
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero, gap: spacing.xxs },
});
