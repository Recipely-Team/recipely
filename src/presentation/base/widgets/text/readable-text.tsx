import { useContext } from 'react';
import { Text, type TextProps } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import { isString } from '@core/guards/type-guards';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { useScreenElement } from '@presentation/base/hooks/assistant/screen/use-screen-element';
import { rightToLeftLine } from '@presentation/base/widgets/direction/right-to-left-line';
import { RIGHT_TO_LEFT_TEXT } from '@presentation/base/widgets/direction/right-to-left-text';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';
import { useIsJoinedScript } from '@presentation/i18n/use-is-joined-script';
import { InsideTextContext } from '@presentation/base/widgets/text/inside-text-context';
import { tallScriptLine } from '@presentation/base/widgets/text/tall-script-line';
import { withOverhangRoom } from '@presentation/base/widgets/text/overhang-room';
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
 * - **Arabic and Hindi letters join**, and letter spacing pulls them apart, so no
 *   text in those languages is spaced, whatever its style asks for.
 * - **Hindi is taller than its line**, so a line holding it is raised (`tallScriptLine`).
 * - **Hidden from accessibility is hidden from the assistant**: the assistant
 *   reads what a screen reader would.
 */
export const ReadableText = (props: TextProps): React.JSX.Element => {
  const isJoinedScript = useIsJoinedScript();
  const isRightToLeft = useIsRightToLeft();
  const isInsideText = useContext(InsideTextContext);
  useScreenElement(ScreenElementKind.Text, () => ({
    label:
      props.accessibilityElementsHidden === true || props.importantForAccessibility === 'no-hide-descendants'
        ? CharConstants.empty
        : textOfChildren(props.children, false),
  }));
  const words = textOfChildren(props.children, false);
  const roomy = isInsideText ? props.children : withOverhangRoom(props.children);
  const children = isString(props.children) ? roomy : <InsideTextContext value>{roomy}</InsideTextContext>;
  const tallLine = tallScriptLine(words, props.style);
  if (!isJoinedScript && tallLine === undefined) return <Text {...props}>{children}</Text>;
  const direction = isRightToLeft ? [RIGHT_TO_LEFT_TEXT, rightToLeftLine(words)] : undefined;
  return <Text {...props} style={[direction, props.style, isJoinedScript ? UNSPACED : undefined, tallLine]}>{children}</Text>;
};

const UNSPACED = { letterSpacing: ValueConstants.zero };
