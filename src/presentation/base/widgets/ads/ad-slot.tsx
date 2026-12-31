import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useAdsReady } from '@presentation/base/hooks/ads/use-ads-ready';
import { useIsPremium } from '@presentation/base/hooks/subscriptions/use-is-premium';
import { spacing } from '@presentation/base/theme';
import type { AdSlotProps } from '@presentation/base/widgets/ads/ad-slot-props';
import { UnknownFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { FailureReporter } from '@presentation/base/errors/failure-reporter';

/** Units whose failure has already been reported once this session. */
const reported = new Set<string>();

/**
 * One banner, or nothing at all. **Native build** — see `ad-slot.web.tsx`.
 *
 * @remarks
 * - **Nothing is the default, and failure returns to it.** The slot occupies no
 *   space until an ad has actually loaded, and gives the space back if one
 *   fails — a reserved empty box is a hole in the layout that says an ad should
 *   have been there, which is worse for the reader than no ad.
 * - **The banner is anchored, never inserted mid-content.** It is a row of a
 *   list or a strip under a finished checklist, so nothing the user was reading
 *   moves when it appears.
 * - **`ANCHORED_ADAPTIVE_BANNER`, not a fixed size.** It asks for a height
 *   suited to the width instead of a 320×50 rectangle stretched or letterboxed
 *   on everything from a small phone to a tablet.
 * - **The width is asked for, not styled on.** An adaptive banner defaults to
 *   the DEVICE width and renders at it regardless of the padding around it, so
 *   the feed banner ran edge to edge while every card beside it was inset. The
 *   fix is to request the narrower size — `width` reaches the SDK, which
 *   returns a creative built for it. Clipping or scaling the view instead would
 *   alter a served ad, which is the thing the network's policy forbids, so the
 *   container carries no radius of its own however card-like the neighbours.
 * - **The SSP's reason is kept, not thrown away.** `onAdFailedToLoad` used to
 *   be `() => setFailed(true)`, which collapsed every cause into the same empty
 *   space: a brand-new unit with no inventory (code 3, "no fill") looked
 *   exactly like a unit id that does not exist or an app id the manifest never
 *   received (code 1, "invalid request"). Rendering nothing is still right —
 *   the reason belongs in the crash report, not on the screen.
 * - **Once per unit per session.** A feed shows a banner every ten rows, so
 *   reporting each failure would file the same report dozens of times in one
 *   scroll. The first one carries the whole message; the rest add nothing.
 */
export const AdSlot = ({ unitId, accessibilityLabel, width }: AdSlotProps): React.JSX.Element | null => {
  const isReady = useAdsReady();
  const isPremium = useIsPremium();
  const [isLoaded, setLoaded] = useState(false);
  const [hasFailed, setFailed] = useState(false);

  const onFailed = useCallback(
    (error: Error): void => {
      setFailed(true);
      if (reported.has(unitId)) return;
      reported.add(unitId);
      FailureReporter.report(
        new UnknownFailure(DiagnosticMessage.ads.bannerFailed(error.message)),
        'AdSlot.load',
      );
    },
    [unitId],
  );

  // Premium shows no ads, anywhere.
  if (isPremium || !isReady || hasFailed) return null;

  return (
    <View
      collapsable={false}
      style={isLoaded ? styles.slot : styles.pending}
      accessible={isLoaded}
      accessibilityLabel={accessibilityLabel}
    >
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        {...(width === undefined ? {} : { width })}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={onFailed}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  slot: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  // In the tree to request an ad, taking no room until one arrives.
  pending: {
    height: 0,
    overflow: 'hidden',
  },
});
