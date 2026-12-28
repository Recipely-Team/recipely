import { shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import { shoppingSections } from '@presentation/app/shopping-list/model/shopping-sections';
import { shoppingShareText } from '@presentation/app/shopping-list/model/shopping-share-text';
import { en } from '@presentation/i18n/locales/en';

const WORDS = { title: 'Shopping list', decimalMark: ',' };
const TITLES = { aisles: en.mealPlan.aisles, completed: 'Completed' };

/** The shared list reads as a checklist anywhere it is pasted: open boxes to buy, ticked ones done. */
describe('shoppingShareText', () => {
  it('writes to-buy lines as open boxes and bought ones as ticked, with amounts in the locale', () => {
    const items = [
      shoppingItemOf({ id: 'b', label: 'salt', quantity: null, unit: null, position: 0 }),
      shoppingItemOf({ id: 'a', label: 'potatoes', quantity: 1.5, unit: 'kg', position: 1 }),
      shoppingItemOf({ id: 'c', label: 'milk', quantity: 1, unit: 'l', checked: true, position: 2 }),
    ];

    expect(shoppingShareText(shoppingSections(items, TITLES), WORDS)).toBe(
      ['Shopping list', '', 'Produce', '☐ 1,5 kg potatoes', '', 'Spices & oils', '☐ salt', '', 'Completed', '☑ 1 l milk'].join('\n'),
    );
  });

  it('leaves out an aisle with nothing in it', () => {
    const items = [shoppingItemOf({ id: 'a', label: 'eggs', quantity: null, unit: null, position: 0 })];

    expect(shoppingShareText(shoppingSections(items, TITLES), WORDS)).toBe('Shopping list\n\nDairy & eggs\n☐ eggs');
  });
});
