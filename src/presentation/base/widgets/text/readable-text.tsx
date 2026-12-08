import { Text, type TextProps } from 'react-native';
import { CharConstants } from '@core/constants';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { useScreenElement } from '@presentation/base/hooks/assistant/screen/use-screen-element';
import { textOfChildren } from '@presentation/base/hooks/assistant/screen/text-of-children';

/**
 * React Native's `Text`, plus a place on the assistant's view of the screen.
 *
 * @remarks
 * - **The only way text reaches the screen.** `check:structure` rule BF blocks a
 *   raw `<Text>` anywhere else, because text that does not register is text the
 *   voice assistant cannot read — a toast, a photo credit, a span inside a
 *   heading all went unread that way.
 * - **No styling of its own**, so swapping a raw `Text` for it changes nothing on
 *   screen; `ThemedText` renders through it and adds the typography.
 * - **Its own words only.** A nested `ReadableText` registers itself, so reading
 *   the nested words here too would say them twice.
 * - **Hidden from accessibility is hidden from the assistant**: the assistant
 *   reads what a screen reader would.
 */
export const ReadableText = (props: TextProps): React.JSX.Element => {
  useScreenElement(ScreenElementKind.Text, () => ({
    label:
      props.accessibilityElementsHidden === true || props.importantForAccessibility === 'no-hide-descendants'
        ? CharConstants.empty
        : textOfChildren(props.children, false),
  }));
  return <Text {...props} />;
};
