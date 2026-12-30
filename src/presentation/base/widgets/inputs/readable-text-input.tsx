import type { Ref } from 'react';
import { TextInput, type TextInputProps, type TextInputInstance } from 'react-native';
import { emptyFieldDirection, RIGHT_TO_LEFT_TEXT } from '@presentation/base/widgets/direction/right-to-left-text';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';
import { useInputScreenText } from '@presentation/base/hooks/assistant/screen/use-input-screen-text';

/** iOS content types that mark a secret, whatever the field's visibility toggle says. */
const SECRET_CONTENT_TYPES: ReadonlySet<TextInputProps['textContentType']> = new Set<TextInputProps['textContentType']>([
  'password',
  'newPassword',
  'oneTimeCode',
  'creditCardNumber',
  'creditCardSecurityCode',
]);

/** Autofill hints that mark a secret, on Android and the web. */
const SECRET_AUTOCOMPLETE: ReadonlySet<TextInputProps['autoComplete']> = new Set<TextInputProps['autoComplete']>([
  'password',
  'new-password',
  'current-password',
  'one-time-code',
  'sms-otp',
  'cc-number',
  'cc-csc',
]);

export interface ReadableTextInputProps extends TextInputProps {
  ref?: Ref<TextInputInstance>;
  /**
   * The field holds a secret even while it is shown in clear text — a password
   * with its eye toggle on. Never read out, never placed in a tool result.
   */
  isSecret?: boolean;
}

/**
 * React Native's `TextInput`, plus its typed text on the assistant's view of the screen.
 *
 * @remarks
 * - **The only way a field reaches the screen.** `check:structure` rule BF blocks
 *   a raw `<TextInput>` anywhere else: a field that does not register is one
 *   the voice assistant cannot read back — a draft being written, a search, a
 *   shopping item, a message.
 * - **A secret is never read**, on three counts: `secureTextEntry`, an explicit
 *   `isSecret` (a revealed password turns `secureTextEntry` off), and the
 *   platform's own content hints for passwords, one-time codes and card numbers.
 *   A field hidden from accessibility is not read either.
 * - **No behaviour of its own**: props and the ref go straight through; in Arabic it only
 *   keeps the hint and the text on the reading side.
 */
export const ReadableTextInput = ({ ref, isSecret = false, ...props }: ReadableTextInputProps): React.JSX.Element => {
  const isRightToLeft = useIsRightToLeft();
  useInputScreenText({
    value: props.value ?? props.defaultValue,
    isHidden: props.accessibilityElementsHidden === true || props.importantForAccessibility === 'no-hide-descendants',
    isSecure:
      isSecret ||
      props.secureTextEntry === true ||
      SECRET_CONTENT_TYPES.has(props.textContentType) ||
      SECRET_AUTOCOMPLETE.has(props.autoComplete),
  });
  if (!isRightToLeft) return <TextInput ref={ref} {...props} />;
  return (
    <TextInput
      ref={ref}
      {...props}
      {...emptyFieldDirection(isRightToLeft, props.value ?? props.defaultValue)}
      style={[RIGHT_TO_LEFT_TEXT, props.style]}
    />
  );
};
