import { CharConstants, ValueConstants } from '@core/constants';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { groceryKey } from '@domain/meal-plan/shopping/grocery-key';

/** Letters and digits of any script; the rest separates words. */
const WORDS = /[\p{L}\p{M}\p{N}]+/gu;
/** Scripts written without spaces between words: matched as a run of text, not word by word. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const NOTE = /\s*[,(（、].*$/u;
const MIN_STEM = 3;
/** The longest ending a word may carry in the step: "soğan" → "soğanları". */
const MAX_ENDING = 4;
/** Words that join a name in the languages that put the thing first ("huile d'olive", "aceite de oliva"). */
const JOINERS: ReadonlySet<string> = new Set(['de', 'del', 'di', 'da', 'do', 'dos', 'das', 'd']);
/** "玉ねぎ 1個": in unspaced scripts the amount follows the name. */
const NAME_END = /[\s\p{N}]/u;

const wordsOf = (text: string): string[] => groceryKey(text).match(WORDS) ?? [];

const isSameWord = (word: string, inStep: string): boolean => {
  if (word === inStep) return true;
  if (word.length < MIN_STEM) return false;
  const [short, long] = word.length <= inStep.length ? [word, inStep] : [inStep, word];
  return short.length >= MIN_STEM && long.startsWith(short) && long.length - short.length <= MAX_ENDING;
};

const includesAll = (inStep: readonly string[], wanted: readonly string[]): boolean =>
  wanted.every((word) => inStep.some((other) => isSameWord(word, other)));

/**
 * Which ingredients each step adds, read from the text, for a recipe no model
 * has mapped: positions per step, each ingredient once, in the first step that names it.
 *
 * @remarks
 * - **It would rather say nothing than be wrong.** An ingredient counts as named
 *   by its head word only when no other line shares that word; "red pepper" and
 *   "black pepper" each need every word.
 * - **The head is the last word** ("olive oil", "kuru soğan") — unless the recipe is
 *   in a language that puts it first, and then every word has to be there.
 * - **Endings are allowed, not understood**: "soğanları" names "soğan".
 */
export const guessStepIngredients = (ingredients: readonly string[], instructions: readonly string[]): number[][] => {
  const lines = ingredients.flatMap((raw, index) => {
    const line = IngredientLine.of(raw);
    const name = line.isIngredient ? line.name.replace(NOTE, CharConstants.empty) : CharConstants.empty;
    const words = wordsOf(name);
    return words.length === ValueConstants.zero ? [] : [{ index, name, words, head: words.slice(ValueConstants.minusOne) }];
  });
  const isHeadLast = !lines.some(({ words }) => words.some((word) => JOINERS.has(word)));
  const steps = instructions.map((text) => ({ key: groceryKey(text), words: wordsOf(text), adds: [] as number[] }));

  for (const { index, name, words, head } of lines) {
    const isShared = lines.some((other) => other.index !== index && includesAll(other.head, head));
    const wanted = isHeadLast && !isShared ? head : words;
    const [unspaced] = UNSPACED.test(name) ? name.trim().split(NAME_END) : [];
    const step = steps.find((it) => (unspaced === undefined ? includesAll(it.words, wanted) : it.key.includes(groceryKey(unspaced))));
    step?.adds.push(index);
  }
  return steps.map((step) => step.adds);
};
