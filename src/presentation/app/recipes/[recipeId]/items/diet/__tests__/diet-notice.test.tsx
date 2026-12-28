import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { GUEST_DIET_KEY } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { DietProfile } from '@domain/diet/diet-profile';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';
import { DietNotice } from '@presentation/app/recipes/[recipeId]/items/diet/diet-notice';
import { personalFacts } from '@presentation/app/recipes/[recipeId]/model/personal-facts';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const noEggs = DietProfile.empty.withAvoided('eggs', true);
const EGGS: IngredientContent = { line: 0, food: 'egg', kinds: ['eggs'] };

const words = (profile: DietProfile, contents?: readonly IngredientContent[]): string[] => {
  dietStore.setState({ byPerson: { [GUEST_DIET_KEY]: profile } });
  const recipe = recipeEntityOf(contents === undefined ? {} : { contents });
  // An icon draws a private-use character once its font is in; it is not words.
  return textContent(renderComponent(<DietNotice recipe={recipe} lines={['4 eggs', '2 tomatoes']} />).root).filter((text) => /\w/.test(text));
};

describe('DietNotice', () => {
  afterEach(() => dietStore.setState({ byPerson: {} }));

  it('says nothing to somebody who avoids nothing', () => {
    expect(words(DietProfile.empty, [EGGS])).toEqual([]);
  });

  it('names the line as shown, what it holds, a swap, and that it can miss things', () => {
    expect(words(noEggs, [EGGS])).toEqual([
      t().diet.found.replace('{x}', t().diet.kinds.eggs),
      `4 eggs (${t().diet.kinds.eggs})`,
      `${t().diet.swap}: ${t().diet.swaps.flaxEgg}`,
      t().diet.caution,
    ]);
  });

  it('shows a finding without a swap when there is none for the food', () => {
    expect(words(noEggs, [{ ...EGGS, food: 'something new' }]).join('|')).not.toContain(t().diet.swap);
  });

  // "We couldn't check" shown as "nothing found" reads as a go-ahead to somebody with an allergy.
  it('keeps "nothing found" apart from "could not check"', () => {
    expect(words(noEggs, [])).toEqual([t().diet.nothing]);
    expect(words(noEggs)).toEqual([t().diet.unread]);
  });

  it('tells the assistant the note and what was found, and nothing when there is neither', () => {
    expect(personalFacts('less salt', noEggs.check([EGGS]))).toEqual(['myNote="less salt"', 'dietCheck=found', 'avoidedHere=eggs']);
    expect(personalFacts(null, noEggs.check(null))).toEqual(['dietCheck=unread']);
    expect(personalFacts(null, DietProfile.empty.check(null))).toEqual([]);
  });
});
