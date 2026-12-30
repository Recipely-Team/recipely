import { Chars } from '@shared-kernel/core';
import { Children, type ReactNode } from 'react';
import { textOfChildren } from '@presentation/base/hooks/assistant/screen/text-of-children';

/** Arabic and Devanagari: scripts whose letters reach past the width they are counted as. */
const OVERHANGS = /[\u0600-\u06FF\u0900-\u097F]/;

const NO_BREAK_SPACE = Chars.noBreakSpace;

/**
 * Ends Hindi and Arabic text with a no-break space, so its last word stays on the line.
 *
 * @remarks
 * - **Android 15 breaks lines by the ink, React Native measures by the count.** A Hindi letter reaches a
 *   little past its counted width, so a label sized to its own text was one pixel short when drawn: the last
 *   word moved to a second line outside the box. "Add to diary" read "to diary", "30 minutes" read "30".
 * - **A no-break space**, because it is counted and has no ink. An ordinary one is not counted at a line's end.
 * - **Nested words count**: the outermost text adds the space, so none lands in mid-sentence.
 * - **Looks at the words, not the app's language**: the language list shows "हिन्दी" in every language.
 */
export const withOverhangRoom = (children: ReactNode): ReactNode => {
  if (!OVERHANGS.test(textOfChildren(children, true))) return children;
  return [...Children.toArray(children), NO_BREAK_SPACE];
};
