import { ValueConstants } from '@core/constants';

/** The mouth's scale at silence and at full voice; the drawn mouth is the fully open one. */
const MOUTH = {
  closedHeight: 0.15,
  openHeight: 1,
  closedWidth: 0.9,
  openWidth: 1,
} as const;

/**
 * The mouth shape for a voice level from 0 (silence) to 1 (loudest).
 *
 * @remarks
 * - **Lip-sync, not a loop.** The speaking chef opened and closed its mouth on
 *   a fixed rhythm whether or not sound was coming out (owner, 2026-12-02:
 *   "there should be lip movements"). The mouth now follows the assistant's
 *   live audio level — open on loud syllables, nearly shut in the pauses.
 * - A worklet: the UI thread calls it every frame.
 */
export const voiceMouth = (level: number): { readonly sx: number; readonly sy: number } => {
  'worklet';
  const v = Math.min(ValueConstants.one, Math.max(ValueConstants.zero, level));
  return {
    sx: MOUTH.closedWidth + (MOUTH.openWidth - MOUTH.closedWidth) * v,
    sy: MOUTH.closedHeight + (MOUTH.openHeight - MOUTH.closedHeight) * v,
  };
};
