import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ValueConstants } from '@core/constants';
import { GamesAvailability } from '@application/games/games-availability';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { RoutePaths } from '@presentation/base/constants';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { useGamesAvailability } from '@presentation/base/hooks/games/use-games-availability';

/** Profile's way into the Games hub; renders nothing while the `games` flag is off (rule 23g). */
export const ProfileGamesRow = (): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const availability = useGamesAvailability();
  if (availability !== GamesAvailability.On) return null;
  return (
    <Pressable
      onPress={() => router.push(RoutePaths.games)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressed : opacities.full }]}
    >
      <View style={[styles.icon, { backgroundColor: colors.primaryLight }]}>
        <Ionicons name="game-controller-outline" size={iconSizes.md} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <SizedText size={fontSizes.medium} weight={fontWeights.bold}>
          {t.games.rowTitle}
        </SizedText>
        <SizedText size={fontSizes.small} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
          {t.games.rowSubtitle}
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
  icon: { width: controlSizes.iconBtn, height: controlSizes.iconBtn, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero, gap: spacing.xxs },
});
