import { GUEST_DIET_KEY } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { DietProfile } from '@domain/diet/diet-profile';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';
import { DietNotice } from '@presentation/base/widgets/diet/diet-notice';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const noEggs = DietProfile.empty.withAvoided('eggs', true);
const EGGS: IngredientContent = { line: 0, food: 'egg', kinds: ['eggs'] };

const words = (profile: DietProfile, contents?: readonly IngredientContent[], hasUnread = false): string[] => {
  dietStore.setState({ byPerson: { [GUEST_DIET_KEY]: profile } });
  // An icon draws a private-use character once its font is in; it is not words.
  return textContent(renderComponent(<DietNotice contents={contents ?? null} lines={['4 eggs', '2 tomatoes']} hasUnread={hasUnread} />).root).filter((text) => /\w/.test(text));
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

  it('says the lines the cook changed were not checked, beside what was found and instead of "nothing found"', () => {
    expect(words(noEggs, [], true)).toEqual([t().diet.edited]);
    expect(words(noEggs, [EGGS], true).slice(-2)).toEqual([t().diet.edited, t().diet.caution]);
  });
});
