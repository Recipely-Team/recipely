import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { fontSizes, fontWeights, lineHeights, spacing } from '@presentation/base/theme';
import { useTextLineHeight } from '@presentation/base/theme/tokens/typography/use-text-line-height';
import { ValueConstants } from '@core/constants';

export interface NotificationBannerTextProps {
  title: string;
  time: string;
  body: string;
  commentText: string | undefined;
}

/** From this font scale up, the body gets a third line (spec: the card grows, nothing is clipped). */
const LARGE_TEXT_SCALE = 1.5;
const OPEN_QUOTE = '\u201C';
const CLOSE_QUOTE = '\u201D';

/**
 * The banner's words: the title with its time (the time drops under the title when they do not fit),
 * the body, and for a comment the comment's own words, muted, in curly quotes.
 */
export const NotificationBannerText = ({ title, time, body, commentText }: NotificationBannerTextProps): React.JSX.Element => {
  const { fontScale } = useWindowDimensions();
  const medium = useTextLineHeight(fontSizes.medium, lineHeights.snug);
  const small = useTextLineHeight(fontSizes.small, lineHeights.snug);
  const caption = useTextLineHeight(fontSizes.caption, lineHeights.snug);
  const bodyLines = fontScale >= LARGE_TEXT_SCALE ? ValueConstants.three : ValueConstants.two;
  return (
    <View style={styles.column}>
      <View style={styles.titleRow}>
        <ThemedText
          numberOfLines={ValueConstants.two}
          style={[styles.title, { fontSize: fontSizes.medium, lineHeight: medium }]}
        >
          {title}
        </ThemedText>
        <ThemedText muted style={[styles.time, { fontSize: fontSizes.small, lineHeight: small }]}>
          {time}
        </ThemedText>
      </View>
      {body.length > ValueConstants.zero ? (
        <ThemedText numberOfLines={bodyLines} style={{ fontSize: fontSizes.caption, lineHeight: caption }}>
          {body}
        </ThemedText>
      ) : null}
      {commentText !== undefined ? (
        <ThemedText muted numberOfLines={bodyLines} style={{ fontSize: fontSizes.caption, lineHeight: caption }}>
          {`${OPEN_QUOTE}${commentText}${CLOSE_QUOTE}`}
        </ThemedText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  column: { flex: ValueConstants.one, gap: spacing.xxs },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.sm },
  title: { flexShrink: ValueConstants.one, fontWeight: fontWeights.bold },
  time: { marginLeft: 'auto' },
});
