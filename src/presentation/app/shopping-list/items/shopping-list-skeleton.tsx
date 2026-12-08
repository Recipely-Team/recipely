import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, radii, spacing } from '@presentation/base/theme';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText } from '@presentation/base/widgets/loading/skeleton-text';
import { useTranslations } from '@presentation/i18n';

/** Rows shown while the list loads. */
const ROWS = 5;

/**
 * The shopping list while it loads: rows shaped like `ShoppingItemRow` — the
 * tick box, the item line at its real height, room for the edit and remove
 * buttons — with the list's own spacing, so it does not jump when it fills in.
 * Keep it in step with `shopping-item-row.tsx`.
 */
export const ShoppingListSkeleton = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.list} accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      {Array.from({ length: ROWS }, (_, i) => (
        <View key={i} style={[styles.row, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
          <View style={styles.tick}>
            <SkeletonLoader width={controlSizes.checkbox} height={controlSizes.checkbox} borderRadius={radii.sm} />
            <SkeletonText variant="body" width="60%" style={styles.text} />
          </View>
          <View style={styles.button} />
          <View style={styles.button} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  tick: {
    flex: ValueConstants.one,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: controlSizes.touchTarget,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
  },
  text: { flex: ValueConstants.one },
  button: { width: controlSizes.touchTarget, height: controlSizes.touchTarget },
});
