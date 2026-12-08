import { isString } from '@core/guards/type-guards';
import { CharConstants } from '@core/constants';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { useScreenElement } from '@presentation/base/hooks/assistant/screen/use-screen-element';

/** What a text field lends the assistant's reading of the screen. */
interface InputScreenText {
  /** The field's current value; only a non-empty string is read. */
  value: unknown;
  /** Hidden from accessibility is hidden from the assistant too — matches `ThemedText`. */
  isHidden?: boolean;
  /** A secret (password, one-time code) is never read out or put in a result. */
  isSecure?: boolean;
}

/**
 * Puts an editable field's typed text on the assistant's view of the screen.
 *
 * @remarks
 * - **Why**: `ThemedText` registers itself so the assistant reads what the user
 *   reads, but a field the user is TYPING into is a `TextInput`, which did not —
 *   so a recipe being drafted (its name, ingredients and steps are all text
 *   fields) was invisible to "read me this page" unless the screen also kept a
 *   bespoke describer, and the moment that describer was not the focused one the
 *   page fell silent. Registering the value here gives every field the same
 *   always-on presence a label has.
 * - **A secret is never read.** A password or a one-time code is text on screen,
 *   but reading it aloud or placing it in a tool result is exactly what must not
 *   happen, so `isSecure` registers nothing.
 */
export const useInputScreenText = ({ value, isHidden = false, isSecure = false }: InputScreenText): void => {
  useScreenElement(ScreenElementKind.Text, () => ({
    label: isHidden || isSecure || !isString(value) ? CharConstants.empty : value,
  }));
};
