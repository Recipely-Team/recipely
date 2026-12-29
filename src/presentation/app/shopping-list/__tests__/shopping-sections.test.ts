import { shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import { shoppingRows } from '@presentation/app/shopping-list/model/shopping-rows';
import { shoppingSections } from '@presentation/app/shopping-list/model/shopping-sections';
import { en } from '@presentation/i18n/locales/en';

const TITLES = { aisles: en.mealPlan.aisles, completed: 'Completed' };
const line = (id: string, label: string, checked = false) => shoppingItemOf({ id, label, checked, position: 0 });

/** The list used to be in the order things were added, so the shopper crossed the shop for every line. */
describe('the shopping list by aisle', () => {
  const sections = shoppingSections([line('1', 'Un'), line('2', 'Domates'), line('3', 'Süt'), line('4', 'Soğan'), line('5', 'Yumurta', true)], TITLES);

  it('puts lines of one aisle together, aisles in the order of a shop, ticked lines last', () => {
    expect(sections.map(({ title, lines }) => [title, lines.map((item) => item.label)])).toEqual([
      ['Produce', ['Domates', 'Soğan']],
      ['Dairy & eggs', ['Süt']],
      ['Pantry', ['Un']],
      ['Completed', ['Yumurta']],
    ]);
  });

  it('gives each section one heading row with its count', () => {
    const headings = shoppingRows(sections).filter((row) => row.kind === 'heading');

    expect(headings.map((row) => [row.title, row.count])).toEqual([['Produce', 2], ['Dairy & eggs', 1], ['Pantry', 1], ['Completed', 1]]);
    expect(new Set(shoppingRows(sections).map((row) => row.key)).size).toBe(9);
  });
});
