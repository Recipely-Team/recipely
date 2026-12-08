import { StyleSheet, View } from 'react-native';
import { avatarSizes, fontSizes, lineHeights, spacing } from '@presentation/base/theme';
import { SkeletonRow } from '@presentation/base/widgets/loading/skeleton-row';
import { useTranslations } from '@presentation/i18n';

/** Rows shown while the inbox loads — about a phone screen's worth. */
const ROWS = 7;

/**
 * The inbox while it loads: rows shaped like `NotifRow` — the avatar, the
 * action line and the time line at their real sizes, with the row's own
 * padding — so the inbox does not jump when it fills in. Keep it in step with
 * `notif-row.tsx`.
 */
export const NotifListSkeleton = (): React.JSX.Element => {
  const t = useTranslations();
  return (
    <View accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      {Array.from({ length: ROWS }, (_, i) => (
        <SkeletonRow
          key={i}
          leading={avatarSizes.md}
          lines={[
            { size: fontSizes.body, ratio: lineHeights.snug, width: '80%' },
            { variant: 'caption', width: '35%' },
          ]}
          style={styles.row}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
});
