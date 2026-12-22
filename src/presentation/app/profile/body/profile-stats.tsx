import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { type Href, useRouter } from 'expo-router';
import { RoutePaths } from '@presentation/base/constants';
import { StoreStatus } from '@application/store/store-status';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, lineHeights, lineHeightFor, letterSpacings, borderWidths, opacities } from '@presentation/base/theme';
import { useTranslations, useLocale } from '@presentation/i18n';
import { upperCase } from '@presentation/i18n/upper-case';
import type { ProfileStatsState } from '@presentation/app/profile/model/profile-stats-state';
import { ValueConstants } from '@core/constants';
import { formatCompactCount } from '@presentation/base/utils/format-compact-count';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';

const STAT_VALUE_SIZE = fontSizes.subtitle;
const STAT_VALUE_LINE = lineHeightFor(STAT_VALUE_SIZE, lineHeights.tight);
const STAT_LABEL_SIZE = fontSizes.small;
const STAT_LABEL_TRACKING = letterSpacings.wide;
/** The shimmer standing in for a number while the stats load. */
const STAT_VALUE_PLACEHOLDER_WIDTH = '45%';

export interface ProfileStatsProps {
  stats: ProfileStatsState;
  /** The wide web card's 2×2 tiles instead of the phone's 1×4 strip. */
  isGrid?: boolean;
}

/**
 * Renders the recipes / likes / views / saved row with loading + error branches.
 * "Recipes" and "Saved" open those My Recipes tabs — they read as links, so
 * they are; likes and views have nowhere to go and stay plain.
 *
 * @remarks
 * - **Loading takes the loaded shape.** A spinner stood where the row goes, and
 *   the card changed height when the numbers came (reported on the Mac,
 *   2026-12-02). The placeholder is the same row or grid with the real labels
 *   and a shimmer the height of a number, so nothing moves when it fills in.
 */
export const ProfileStats = ({ stats, isGrid = false }: ProfileStatsProps): React.JSX.Element | null => {
  const t = useTranslations();
  const locale = useLocale();
  const colors = useTheme().colors;
  const router = useRouter();

  const frameStyle = isGrid
    ? styles.statsGrid
    : [styles.statsRow, { backgroundColor: colors.surface, borderColor: colors.cardBorder }];
  const cellStyle = (idx: number, count: number) => [
    isGrid ? [styles.statTile, { backgroundColor: colors.surface }] : styles.statCell,
    !isGrid && idx < count - ValueConstants.one ? [styles.statDivider, { borderRightColor: colors.border }] : null,
  ];

  if (stats.status === StoreStatus.Loading) {
    const labels = [t.profile.recipes, t.profile.likes, t.profile.views, t.profile.saved];
    return (
      <View style={frameStyle} accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
        {labels.map((label, idx) => (
          <View key={label} style={cellStyle(idx, labels.length)}>
            <SkeletonLoader width={STAT_VALUE_PLACEHOLDER_WIDTH} height={STAT_VALUE_LINE} borderRadius={radii.sm} />
            <ThemedText variant="caption" muted style={styles.statLabel}>
              {upperCase(label)}
            </ThemedText>
          </View>
        ))}
      </View>
    );
  }

  if (stats.status === StoreStatus.Error) {
    return (
      <Pressable
        onPress={stats.onRetry}
        style={[
          styles.statsError,
          { backgroundColor: colors.surface, borderColor: colors.cardBorder },
        ]}
        accessibilityRole="button"
        accessibilityLabel={t.common.retry}
      >
        <ThemedText variant="caption" muted style={styles.statsErrorText}>
          {stats.message}
        </ThemedText>
        <ThemedText variant="caption" style={[styles.retryText, { color: colors.primary }]}>
          {t.common.retry}
        </ThemedText>
      </Pressable>
    );
  }

  if (stats.status === StoreStatus.Loaded) {
    const openTab = (tab: string) => (): void => router.push(RoutePaths.myRecipesTab(tab) as Href);
    const cells = [
      { value: String(stats.recipeCount), label: t.profile.recipes, onPress: openTab(RoutePaths.myRecipesCreatedTab) },
      { value: formatCompactCount(stats.totalLikes, locale), label: t.profile.likes, onPress: null },
      { value: formatCompactCount(stats.totalViews, locale), label: t.profile.views, onPress: null },
      { value: String(stats.savedCount), label: t.profile.saved, onPress: openTab(RoutePaths.myRecipesSavedTab) },
    ];

    return (
      <View style={frameStyle}>
        {cells.map((stat, idx, arr) => (
          <Pressable
            key={stat.label}
            onPress={stat.onPress ?? undefined}
            disabled={stat.onPress === null}
            accessibilityRole={stat.onPress === null ? 'text' : 'link'}
            accessibilityLabel={`${stat.value} ${stat.label}`}
            style={({ pressed }) => [
              ...cellStyle(idx, arr.length),
              { opacity: pressed ? opacities.pressedSubtle : opacities.full },
            ]}
          >
            <ThemedText style={styles.statValue}>{stat.value}</ThemedText>
            <ThemedText variant="caption" muted style={[styles.statLabel, stat.onPress === null ? null : { color: colors.primary }]}>
              {upperCase(stat.label)}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  statsError: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
    gap: spacing.xs,
    alignItems: 'center',
  },
  statsErrorText: {
    textAlign: 'center',
  },
  retryText: {
    fontWeight: fontWeights.bold,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
    paddingVertical: spacing.md,
  },
  // Two tiles a row: each takes just under half, the gap takes the rest.
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm2,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  statTile: {
    flexBasis: '45%',
    flexGrow: ValueConstants.one,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
  },
  statCell: {
    flex: ValueConstants.one,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statDivider: {
    borderRightWidth: ValueConstants.one,
  },
  statValue: {
    fontWeight: fontWeights.heavy,
    fontSize: STAT_VALUE_SIZE,
    lineHeight: STAT_VALUE_LINE,
  },
  statLabel: {
    fontSize: STAT_LABEL_SIZE,
    fontWeight: fontWeights.semibold,
    letterSpacing: STAT_LABEL_TRACKING,
  },
});
