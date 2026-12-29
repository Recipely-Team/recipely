import { Difficulty } from '@domain/recipes/difficulty';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { t } from '@presentation/i18n';

describe('difficultyLabel', () => {
  it.each([
    [Difficulty.Easy, () => t().recipes.difficultyEasy],
    [Difficulty.Medium, () => t().recipes.difficultyMedium],
    [Difficulty.Hard, () => t().recipes.difficultyHard],
  ])('names %s in the catalogue words', (difficulty, expected) => {
    expect(difficultyLabel(t(), difficulty)).toBe(expected());
  });

  it('reads a lower-case value from the wire the same way', () => {
    expect(difficultyLabel(t(), 'easy' as Difficulty)).toBe(t().recipes.difficultyEasy);
  });

  it('shows a level a newer backend grew as it came instead of printing nothing', () => {
    expect(difficultyLabel(t(), 'EXPERT' as Difficulty)).toBe('EXPERT');
  });
});
