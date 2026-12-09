import { useState } from 'react';
// eslint-disable-next-line no-restricted-imports -- the one place the native Pressable is wrapped
import { Pressable as NativePressable, type GestureResponderEvent, type NativeSyntheticEvent, type PressableProps as NativePressableProps, type TargetedEvent, type ViewInstance } from 'react-native';
import { CharConstants } from '@core/constants';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { useScreenElement } from '@presentation/base/hooks/assistant/screen/use-screen-element';
import { textOfChildren } from '@presentation/base/hooks/assistant/screen/text-of-children';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { focusRing } from '@presentation/base/theme/tokens/effects/focus-ring';

export interface PressableProps extends NativePressableProps {
  ref?: React.Ref<ViewInstance>;
}

/** What a handler receives when the assistant presses: no touch, and nothing to stop. */
const ASSISTANT_PRESS = {
  nativeEvent: {},
  stopPropagation: () => undefined,
  preventDefault: () => undefined,
  persist: () => undefined,
} as unknown as GestureResponderEvent;

/**
 * React Native's `Pressable`, which the assistant can also see and press.
 *
 * @remarks
 * - **A drop-in.** Same name, same props, same rendering; eslint sends every
 *   `Pressable` import here, so a new button is reachable by voice the day it
 *   is written.
 * - **Its name is what a screen reader says**: the accessibility label, else
 *   the words inside it.
 * - **The assistant's press is the user's tap**: the same `onPress`, refused
 *   while disabled.
 * - **A TV remote (or keyboard) shows where it is**: the focused control gets a
 *   ring in the theme's primary colour, drawn as an outline so nothing moves.
 *   Touch does not focus a Pressable, so phones look the same.
 */
export const Pressable = ({ ref, ...props }: PressableProps): React.JSX.Element => {
  useScreenElement(ScreenElementKind.Control, () => ({
    label:
      props.accessibilityLabel ??
      props['aria-label'] ??
      (typeof props.children === 'function' ? CharConstants.empty : textOfChildren(props.children, true)),
    isEnabled: props.disabled !== true && props.accessibilityState?.disabled !== true && props.onPress != null,
    press: () => props.onPress?.(ASSISTANT_PRESS),
  }));
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const { style, onFocus, onBlur } = props;
  const ring = isFocused ? { outlineWidth: focusRing.width, outlineOffset: focusRing.offset, outlineColor: colors.primary, outlineStyle: 'solid' as const } : null;
  return (
    <NativePressable
      ref={ref}
      {...props}
      onFocus={(e: NativeSyntheticEvent<TargetedEvent>) => {
        setIsFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e: NativeSyntheticEvent<TargetedEvent>) => {
        setIsFocused(false);
        onBlur?.(e);
      }}
      style={(state) => [typeof style === 'function' ? style(state) : style, ring]}
    />
  );
};
