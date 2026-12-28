import { AVOIDABLE_KINDS } from '@domain/diet/avoidable-kinds';
import { Diet, type DietType } from '@domain/diet/diet';
import { DietCheckStatus } from '@domain/diet/diet-check-status';
import { DietProfile } from '@domain/diet/diet-profile';
import { swapsFor } from '@domain/diet/swaps/swaps-for';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';

const BUTTER: IngredientContent = { line: 2, food: 'butter', kinds: ['milk'] };
const SOY_SAUCE: IngredientContent = { line: 0, food: 'soySauce', kinds: ['soy', 'gluten'] };
const avoiding = (...kinds: (typeof AVOIDABLE_KINDS)[number][]): DietProfile =>
  kinds.reduce((profile, kind) => profile.withAvoided(kind, true), DietProfile.empty);

describe('DietProfile', () => {
  it.each<[DietType, string[]]>([
    [Diet.None, []],
    [Diet.Vegetarian, ['fish', 'meat', 'pork', 'shellfish']],
    [Diet.Pescatarian, ['meat', 'pork']],
    [Diet.Vegan, ['eggs', 'fish', 'honey', 'meat', 'milk', 'pork', 'shellfish']],
  ])('%s leaves out %p', (diet, kinds) => {
    expect([...DietProfile.empty.withDiet(diet).leftOut()].sort()).toEqual(kinds);
  });

  it('adds and takes away one thing at a time, keeping the diet', () => {
    const profile = avoiding('milk', 'gluten').withDiet(Diet.Pescatarian);
    expect(profile.avoids).toEqual(['gluten', 'milk']);
    expect(profile.withAvoided('milk', false).avoids).toEqual(['gluten']);
    expect(profile.withAvoided('milk', false).diet).toBe(Diet.Pescatarian);
  });

  it('comes back from storage as it was, and drops what it does not know', () => {
    const profile = avoiding('treeNuts').withDiet(Diet.Vegan);
    expect(DietProfile.restore(JSON.parse(JSON.stringify(profile.value))).value).toEqual(profile.value);
    expect(DietProfile.restore({ diet: 'keto', avoids: ['milk', 'lupin', 4] }).value).toEqual({ diet: Diet.None, avoids: ['milk'] });
    expect(DietProfile.restore({ avoids: 'milk' }).isEmpty()).toBe(true);
    expect(DietProfile.restore(null).isEmpty()).toBe(true);
  });

  // A vegan with chicken stock in the recipe was told to try "stock made without celery", which may be meat.
  it('offers a vegan vegetable stock for a meat stock, and no stock at all when celery is out too', () => {
    const vegan = DietProfile.empty.withDiet(Diet.Vegan);
    expect(swapsFor('meatStock', vegan.leftOut())).toEqual(['vegetableStock']);
    expect(swapsFor('meatStock', vegan.withAvoided('celery', true).leftOut())).toEqual([]);
    expect(swapsFor('stock', vegan.withAvoided('celery', true).leftOut())).toEqual([]);
    expect(swapsFor('meatStock', avoiding('celery').leftOut())).toEqual(['celeryFreeStock']);
  });

  it('asks a change to add nothing that breaks the diet, and leaves the instruction alone without one', () => {
    expect(avoiding('peanuts').addToChange('a crunchy topping')).toBe('a crunchy topping\n\nDo not add any ingredient that contains: peanuts.');
    expect(DietProfile.empty.addToChange('spicier')).toBe('spicier');
  });

  describe('check', () => {
    it('says nothing to somebody who avoids nothing, even when the recipe was not read', () => {
      expect(DietProfile.empty.check(null)).toEqual({ status: DietCheckStatus.NotAsked });
    });

    // "No answer" shown as "nothing found" would tell someone with an allergy to go ahead.
    it('never turns an unread recipe into "nothing found"', () => {
      expect(avoiding('milk').check(null)).toEqual({ status: DietCheckStatus.Unread });
      expect(avoiding('milk').check([SOY_SAUCE])).toEqual({ status: DietCheckStatus.NothingFound });
    });

    it('lists what it found in the order of the ingredients, only the kinds avoided', () => {
      expect(avoiding('milk', 'gluten').check([BUTTER, SOY_SAUCE])).toEqual({
        status: DietCheckStatus.Found,
        kinds: ['gluten', 'milk'],
        findings: [
          { line: 0, kinds: ['gluten'], swaps: ['tamari', 'coconutAminos'] },
          { line: 2, kinds: ['milk'], swaps: ['oliveOil'] },
        ],
      });
    });

    it('puts two foods of one line together', () => {
      const line = [{ line: 1, food: 'milk', kinds: ['milk'] }, { line: 1, food: 'cream', kinds: ['milk'] }] as const;
      expect(avoiding('milk').check(line)).toMatchObject({ findings: [{ line: 1, kinds: ['milk'], swaps: ['riceDrink', 'soyDrink', 'coconutCream'] }] });
    });

    it('never suggests a swap that holds something else the person avoids', () => {
      expect(avoiding('gluten', 'soy').check([SOY_SAUCE])).toMatchObject({ findings: [{ swaps: ['coconutAminos'] }] });
      expect(swapsFor('pork', DietProfile.empty.withDiet(Diet.Vegetarian).leftOut())).toEqual(['mushrooms']);
      expect(swapsFor('a food added later', new Set())).toEqual([]);
    });
  });

  it('tells the AI what to leave out, after the words the person wrote', () => {
    expect(DietProfile.empty.addTo('a cake')).toBe('a cake');
    expect(avoiding('milk', 'eggs').addTo('a cake')).toBe('a cake\n\nDo not use any ingredient that contains: milk, eggs.');
    expect(DietProfile.empty.withDiet(Diet.Pescatarian).addTo('dinner')).toBe('dinner\n\nThe recipe must be pescatarian. Do not use any ingredient that contains: meat, pork.');
  });
});
