import { Linking, StyleSheet, View } from 'react-native';
import { ReadableText } from '@presentation/base/widgets/text/readable-text';
import type { CreatorClaim } from '@domain/creators/creator-claim';
import { CreatorStatus } from '@domain/creators/creator-status';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, lineHeights, spacing } from '@presentation/base/theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { CreatorPlatformMark } from '@presentation/base/widgets/creators/creator-platform-mark';
import { creatorMarkGeometry } from '@presentation/base/widgets/creators/creator-mark-geometry';
import { creatorPlatformName } from '@presentation/base/widgets/creators/creator-platform-name';
import { creatorProfileUrl } from '@presentation/base/widgets/creators/creator-profile-url';
import { useTranslations } from '@presentation/i18n';
import { CreatorStatusPill } from '@presentation/app/edit-profile/items/creator-status-pill';
import { CreatorRowAction } from '@presentation/app/edit-profile/items/creator-row-action';

export interface CreatorLinkedRowProps {
  claim: CreatorClaim;
  isBusy: boolean;
  onRemove: () => void;
  onTryAgain: () => void;
}

/**
 * One claimed platform (design spec §7, rev 2): seal, platform and `@handle`
 * (a link to the account once approved), the status pill, what review said,
 * and the one action — Withdraw in review, Unlink once approved, Try again
 * once rejected.
 *
 * @remarks
 * - **A live region** (`status`), so a screen reader announces a decision or a
 *   withdrawal on this platform.
 */
export const CreatorLinkedRow = ({ claim, isBusy, onRemove, onTryAgain }: CreatorLinkedRowProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const copy = t.creators.account;
  const { tag, status } = claim;
  const isApproved = status === CreatorStatus.Approved;
  const body =
    status === CreatorStatus.Pending
      ? copy.pendingBody
      : isApproved
        ? copy.approvedBody
        : copy.rejectedBody.replace('{handle}', tag.displayHandle);

  return (
    <View role="status" accessibilityLiveRegion="polite" style={styles.row}>
      <View style={styles.head}>
        <CreatorPlatformMark platform={tag.platform} size={creatorMarkGeometry.row} />
        <View style={styles.names}>
          <SizedText size={fontSizes.body} weight={fontWeights.bold}>
            {creatorPlatformName(t, tag.platform)}
          </SizedText>
          <SizedText size={fontSizes.caption} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
            {isApproved ? (
              <ReadableText
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(creatorProfileUrl(tag)).catch((err: unknown) => {
                    if (__DEV__) console.warn('[CreatorLinkedRow] could not open the account', err);
                  })
                }
                style={styles.link}
              >
                {tag.displayHandle}
              </ReadableText>
            ) : (
              tag.displayHandle
            )}
          </SizedText>
        </View>
        <CreatorStatusPill claim={claim} />
      </View>
      <SizedText size={fontSizes.caption} ratio={lineHeights.normal}>
        {body}
      </SizedText>
      {status === CreatorStatus.Rejected ? (
        <CreatorRowAction label={copy.resubmit} primary loading={false} disabled={isBusy} onPress={onTryAgain} />
      ) : (
        <CreatorRowAction
          label={isApproved ? copy.remove : copy.withdraw}
          primary={false}
          loading={false}
          disabled={isBusy}
          onPress={onRemove}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  names: {
    flex: ValueConstants.one,
    minWidth: ValueConstants.zero,
  },
  link: {
    textDecorationLine: 'underline',
  },
});
