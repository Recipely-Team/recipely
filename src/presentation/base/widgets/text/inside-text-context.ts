import { createContext } from 'react';

/** True inside a `ReadableText`: a word in the middle of a sentence gets no room added after it. */
export const InsideTextContext = createContext(false);
