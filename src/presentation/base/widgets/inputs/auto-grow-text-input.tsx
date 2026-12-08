import { StyleSheet } from 'react-native';
import type { AutoGrowTextInputProps } from '@presentation/base/widgets/inputs/auto-grow-text-input-props';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';

/**
 * Multi-line text field that grows with what is typed into it instead of
 * scrolling inside a fixed box.
 *
 * On native this needs no measuring: an unconstrained `multiline` TextInput
 * already lays out to its content height, so the only job here is to stop the
 * empty field from collapsing below `minHeight`. The web build needs real work
 * — see `auto-grow-text-input.web.tsx`. Built on `ReadableTextInput`, so what is
 * typed is on the assistant's reading of the screen.
 */
export const AutoGrowTextInput = ({
  minHeight,
  style,
  ...rest
}: AutoGrowTextInputProps): React.JSX.Element => (
  <ReadableTextInput multiline textAlignVertical="top" style={[styles.base, { minHeight }, style]} {...rest} />
);

const styles = StyleSheet.create({
  base: {
    textAlignVertical: 'top',
  },
});
