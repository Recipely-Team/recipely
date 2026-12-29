import { ValueConstants } from '@core/constants';
import type { ReactTestInstance } from 'react-test-renderer';

/**
 * The text currently held by the input whose accessibility label or placeholder is `label`.
 *
 * @remarks
 * Wrappers pass the label down, so several nodes match; the first one carrying a `value`
 * is the input a user sees. Throws when none does, so a typo cannot read as an empty field.
 */
export const inputValueOf = (root: ReactTestInstance, label: string): string => {
  const node = root.findAll(
    (candidate: ReactTestInstance) =>
      (candidate.props['accessibilityLabel'] === label || candidate.props['placeholder'] === label) && typeof candidate.props['value'] === 'string',
  )[ValueConstants.zero];
  if (node === undefined) throw new Error(`no input labelled ${label}`);
  return node.props['value'] as string;
};
