import type { IngredientReading } from '@domain/recipes/contents/ingredient-reading';
import { readingOfLines } from '@domain/recipes/contents/reading-of-lines';

const reading: IngredientReading = {
  ingredients: ['# Cake', '200 g flour', '100 ml oat drink', '4 eggs'],
  contents: [
    { line: 1, food: 'flour', kinds: ['gluten'] },
    { line: 3, food: 'egg', kinds: ['eggs'] },
  ],
};

describe('readingOfLines', () => {
  it('follows a line that moved', () => {
    expect(readingOfLines(reading, ['4 eggs ', '200 g flour'])).toEqual({
      contents: [
        { line: 0, food: 'egg', kinds: ['eggs'] },
        { line: 1, food: 'flour', kinds: ['gluten'] },
      ],
      hasUnread: false,
    });
  });

  // One word turns oat drink into milk; the old reading must not vouch for the new line.
  it('never vouches for a line that was reworded or added', () => {
    expect(readingOfLines(reading, ['200 g flour', '100 ml milk'])).toEqual({
      contents: [{ line: 0, food: 'flour', kinds: ['gluten'] }],
      hasUnread: true,
    });
  });

  it('a new heading or an empty row is not an unread ingredient', () => {
    expect(readingOfLines(reading, ['# Topping', '', '100 ml oat drink'])).toEqual({ contents: [], hasUnread: false });
  });
});
