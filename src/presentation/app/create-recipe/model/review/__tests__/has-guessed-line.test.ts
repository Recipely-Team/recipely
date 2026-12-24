import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import { hasGuessedLine } from '@presentation/app/create-recipe/model/review/has-guessed-line';

const recipe = { ...emptyEditable(), ingredients: ['2 yumurta', ' tuz '], instructions: ['Kaynat', 'Servis et'] };

describe('hasGuessedLine', () => {
  it('is false when nothing was guessed, whatever the recipe holds', () => {
    expect(hasGuessedLine(recipe, new Set())).toBe(false);
  });

  it('is true when an ingredient was guessed', () => {
    expect(hasGuessedLine(recipe, new Set(['2 yumurta']))).toBe(true);
  });

  it('is true when a step was guessed', () => {
    expect(hasGuessedLine(recipe, new Set(['Servis et']))).toBe(true);
  });

  it('matches a line whose surrounding spaces differ from the guessed text', () => {
    expect(hasGuessedLine(recipe, new Set(['tuz']))).toBe(true);
  });

  it('is false when the guessed lines are no longer in the recipe', () => {
    expect(hasGuessedLine(recipe, new Set(['biber']))).toBe(false);
  });
});
