import { guessStepIngredients } from '@domain/recipes/steps/guess-step-ingredients';

describe('guessStepIngredients', () => {
  it('reads which step adds what, through Turkish endings', () => {
    expect(
      guessStepIngredients(
        ['# Çorba için', '2 adet soğan', '1 su bardağı kırmızı mercimek', '1 yemek kaşığı tereyağı'],
        ['Tereyağını eritin.', 'Soğanları ekleyip kavurun.', 'Mercimeği ve suyu ekleyin.'],
      ),
    ).toEqual([[3], [1], []]);
  });

  it('puts an ingredient in the first step that names it, once', () => {
    expect(guessStepIngredients(['250 g flour', '2 eggs'], ['Sift the flour.', 'Beat the egg into the flour.'])).toEqual([[0], [1]]);
  });

  it('takes the thing itself, not its description', () => {
    expect(guessStepIngredients(['2 tbsp olive oil', 'chopped parsley, to serve'], ['Heat the oil.', 'Scatter with parsley.'])).toEqual([[0], [1]]);
  });

  // "cebolla picada" ends in "picada"; matching that alone would give the garlic step the onion.
  it('wants the whole name where the last word is not the thing itself', () => {
    expect(guessStepIngredients(['aceite de oliva', '1 cebolla picada', 'sal'], ['Pica el ajo, picada fina.', 'Agrega la cebolla picada y la sal.'])).toEqual([[], [1, 2]]);
  });

  // Naming the wrong pepper is worse than naming none.
  it('says nothing when a word fits two lines, unless the step names one fully', () => {
    expect(guessStepIngredients(['1 red pepper', '1 tsp black pepper'], ['Slice the pepper.', 'Season with black pepper.'])).toEqual([[], [1]]);
  });

  it('matches names written without spaces between words', () => {
    expect(guessStepIngredients(['玉ねぎ 1個', '鶏肉 200g'], ['玉ねぎを炒める。', '鶏肉を加える。'])).toEqual([[0], [1]]);
  });

  it('has an empty answer for every step of a recipe it cannot read', () => {
    expect(guessStepIngredients([], ['Mix everything.', 'Bake.'])).toEqual([[], []]);
  });
});
