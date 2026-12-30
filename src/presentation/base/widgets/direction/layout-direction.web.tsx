import { View, type ViewStyle } from 'react-native';
import type { LayoutDirectionProps } from '@presentation/base/widgets/direction/layout-direction-props';

/** react-native-web's `dir`: it sets the attribute and tells every style below which side `start` is. */
const directionProps = (isRightToLeft: boolean): object => ({ dir: isRightToLeft ? 'rtl' : 'ltr' });

/** Decorations past the edge (the assistant's pulse) would otherwise make a right-to-left page scroll sideways. */
const CLIPPED = { overflowX: 'clip' } as ViewStyle;

/** The web half of `layout-direction.tsx`: the same component, through the DOM's `dir`. */
export const LayoutDirection = ({ isRightToLeft, style, children }: LayoutDirectionProps): React.JSX.Element => (
  <View {...directionProps(isRightToLeft)} style={[style, CLIPPED]}>{children}</View>
);
