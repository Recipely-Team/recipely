import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import type { ThemedTextVariant } from '@presentation/base/widgets/text/themed-text-variant';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { radii } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

/** A no-break space: one invisible character gives the line its real height. */
const LINE_SPACER = ' ';

/** The text being stood in for: a `ThemedText` variant, or a `SizedText` size. */
type SkeletonTextFont = { readonly variant: ThemedTextVariant } | { readonly size: number; readonly weight?: TextStyle['fontWeight']; readonly ratio?: number };

export type SkeletonTextProps = SkeletonTextFont & {
  /** How much of the line the shimmer covers, as a percentage. */
  width: `${number}%`;
  style?: StyleProp<ViewStyle>;
};

/**
 * A shimmer the exact height of one line of real text.
 *
 * @remarks
 * - **Why not a fixed-height bar.** A line's height comes from its font size
 *   and grows with the user's text-size setting; a bar guessed in points is
 *   wrong at every size but one, and the page jumps when the text arrives
 *   (Profile on the Mac, 2026-12-02). An invisible line in the same font —
 *   the same `ThemedText` variant or `SizedText` size the real line uses —
 *   sets the height; the shimmer is laid over it.
 * - **Silent**: hidden from screen readers and from the assistant's reading.
 */
export const SkeletonText = (props: SkeletonTextProps): React.JSX.Element => (
  <View style={props.style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {'variant' in props ? (
      <ThemedText variant={props.variant} style={styles.invisible} accessibilityElementsHidden>
        {LINE_SPACER}
      </ThemedText>
    ) : (
      <SizedText
        size={props.size}
        {...(props.weight === undefined ? {} : { weight: props.weight })}
        {...(props.ratio === undefined ? {} : { ratio: props.ratio })}
        style={styles.invisible}
        accessibilityElementsHidden
      >
        {LINE_SPACER}
      </SizedText>
    )}
    <View style={[styles.bar, { width: props.width }]}>
      <SkeletonLoader width="100%" height="100%" borderRadius={radii.sm} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  invisible: { opacity: ValueConstants.zero },
  bar: { position: 'absolute', top: ValueConstants.zero, bottom: ValueConstants.zero, start: ValueConstants.zero },
});
