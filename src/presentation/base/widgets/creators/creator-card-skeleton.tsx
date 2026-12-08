import { StyleSheet, View } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { avatarSizes, borderWidths, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText } from '@presentation/base/widgets/loading/skeleton-text';

/**
 * A `CreatorCard` while the Chefs list loads: the same card, avatar and three
 * lines, each the height the real text will take — so the grid does not move
 * when the creators arrive. Keep it in step with `creator-card.tsx`.
 */
export const CreatorCardSkeleton = (): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View style={[styles.card, shadows.sm, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <SkeletonLoader width={avatarSizes.creatorCard} height={avatarSizes.creatorCard} borderRadius={radii.round} />
      <SkeletonText size={fontSizes.body} weight={fontWeights.bold} width="70%" style={[styles.line, styles.name]} />
      <SkeletonText size={fontSizes.caption} width="50%" style={[styles.line, styles.handle]} />
      <SkeletonText size={fontSizes.small} width="80%" style={[styles.line, styles.caption]} />
    </View>
  );
};

const styles = StyleSheet.create({
  // Sized by its content: in the plain wrapping grid there is no cell height for `flex: 1` to fill.
  card: {
    alignItems: 'center',
    paddingTop: spacing.lg2,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
  },
  line: { width: '100%', alignItems: 'center' },
  name: { marginTop: spacing.sm2 },
  handle: { marginTop: spacing.xxs },
  caption: { marginTop: 'auto', paddingTop: spacing.xs2 },
});
