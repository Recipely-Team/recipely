import { StyleSheet, View } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { avatarSizes, borderWidths, radii, spacing, targetSizes } from '@presentation/base/theme';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText } from '@presentation/base/widgets/loading/skeleton-text';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

/** Cards shown while the thread loads. */
const CARDS = 3;
const AVATAR_SIZE = avatarSizes.sm;

/**
 * The comment thread while it loads: cards shaped like `CommentCard` — avatar,
 * author and time, one line of comment, the like row — at their real sizes,
 * so the page below does not jump when the comments arrive. Keep it in step
 * with `comment-card.tsx`.
 */
export const CommentListSkeleton = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.list} accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      {Array.from({ length: CARDS }, (_, i) => (
        <View key={i} style={[styles.card, { borderColor: colors.cardBorder }]}>
          <View style={styles.headerRow}>
            <SkeletonLoader width={AVATAR_SIZE} height={AVATAR_SIZE} borderRadius={radii.round} />
            <View style={styles.headerText}>
              <SkeletonText variant="body" width="40%" />
              <SkeletonText variant="caption" width="25%" />
            </View>
          </View>
          <SkeletonText variant="body" width="85%" style={styles.indented} />
          <View style={[styles.indented, styles.footer]} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { borderRadius: radii.lg, borderWidth: borderWidths.hairline, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xs },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerText: { flex: ValueConstants.one, gap: spacing.xxs },
  indented: { marginStart: AVATAR_SIZE + spacing.sm },
  footer: { minHeight: targetSizes.min },
});
