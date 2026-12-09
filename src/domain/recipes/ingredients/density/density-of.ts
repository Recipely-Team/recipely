import { CharConstants, ValueConstants } from '@core/constants';
import { INGREDIENT_DENSITIES } from '@domain/recipes/ingredients/density/ingredient-density-catalogue';

const LETTER = /\p{L}/u;
/** `"İ".toLowerCase()` leaves a combining dot behind; "İrmik" must read as "irmik". */
const COMBINING_DOT = /̇/g;

const SPELLINGS = INGREDIENT_DENSITIES.flatMap(({ gramsPerMillilitre, aliases }) => aliases.map((alias) => ({ alias, gramsPerMillilitre }))).sort(
  (a, b) => b.alias.length - a.alias.length,
);

const hasWord = (text: string, word: string): boolean => {
  for (let at = text.indexOf(word); at !== ValueConstants.minusOne; at = text.indexOf(word, at + ValueConstants.one)) {
    const before = text.charAt(at - ValueConstants.one);
    const after = text.charAt(at + word.length);
    if (!LETTER.test(before) && !LETTER.test(after)) return true;
  }
  return false;
};

/**
 * The grams per millilitre of an ingredient named `name`, or null when it is
 * poured (not in `INGREDIENT_DENSITIES`, or listed there as never weighed).
 * The longest name found as whole words decides.
 */
export const densityOf = (name: string): number | null => {
  const text = name.toLowerCase().replace(COMBINING_DOT, CharConstants.empty);
  return SPELLINGS.find(({ alias }) => hasWord(text, alias))?.gramsPerMillilitre ?? null;
};
