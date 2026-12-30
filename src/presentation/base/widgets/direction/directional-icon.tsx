import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';
import { ValueConstants } from '@core/constants';

export type DirectionalIconProps = ComponentProps<typeof Ionicons>;

/** The glyphs that point along the line of reading; every other icon looks the same both ways. */
const POINTS_ALONG_READING = /^((chevron|arrow)-(back|forward)|send)(-|$)/;

/**
 * An icon that points the reader's way: the back and forward arrows are
 * mirrored in a right-to-left language, every other glyph is left alone.
 *
 * @remarks
 * - **The only way an arrow reaches the screen** (`check:structure` rule BJ), so
 *   a new screen cannot point an Arabic reader backwards.
 */
export const DirectionalIcon = ({ name, style, ...rest }: DirectionalIconProps): React.JSX.Element => {
  const isRightToLeft = useIsRightToLeft();
  const isMirrored = isRightToLeft && POINTS_ALONG_READING.test(name);
  return <Ionicons {...rest} name={name} style={isMirrored ? [style, MIRRORED] : style} />;
};

const MIRRORED = { transform: [{ scaleX: ValueConstants.minusOne }] };
