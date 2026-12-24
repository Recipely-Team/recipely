/** "Add week to shopping list": every state of the confirm dialog, from loading to failed to the aisle-grouped list. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import type { MealPlanWeek } from '@domain/meal-plan/week/meal-plan-week';
import { GroceryAisle } from '@domain/meal-plan/shopping/grocery-aisle';
import type { PlanShoppingLine } from '@domain/meal-plan/shopping/plan-shopping-line';
import { PlanShoppingSheet } from '@presentation/app/diary/sheets/plan/plan-shopping-sheet';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

type Model = {
  lines: readonly PlanShoppingLine[] | null;
  failure: NetworkFailure | null;
  selected: ReadonlySet<string>;
  isSubmitting: boolean;
  toggle: jest.Mock;
  selectAll: jest.Mock;
  clearAll: jest.Mock;
  retry: jest.Mock;
  submit: jest.Mock;
};

let mockModel: Model;
jest.mock('@presentation/app/diary/hooks/plan/use-plan-shopping', () => ({ usePlanShopping: () => mockModel }));

const lineOf = (key: string, aisle: PlanShoppingLine['aisle'], isStaple = false): PlanShoppingLine => ({ key, label: key, drafts: [], aisle, isStaple, sources: ['Menemen'] });
const week = { start: CalendarDate.of(2026, 10, 12), mealCount: 5 } as unknown as MealPlanWeek;

const modelOf = (overrides: Partial<Model> = {}): Model => ({
  lines: [lineOf('tomato', GroceryAisle.Produce), lineOf('egg', GroceryAisle.Dairy), lineOf('salt', GroceryAisle.Spices, true)],
  failure: null,
  selected: new Set(['tomato', 'egg']),
  isSubmitting: false,
  toggle: jest.fn(),
  selectAll: jest.fn(),
  clearAll: jest.fn(),
  retry: jest.fn(),
  submit: jest.fn(async () => undefined),
  ...overrides,
});

const mount = (model: Model) => {
  mockModel = model;
  const onClose = jest.fn();
  return { ...renderComponent(<PlanShoppingSheet visible week={week} onClose={onClose} />), onClose, model };
};

describe('PlanShoppingSheet', () => {
  it('shows a loading placeholder while the week is being merged, and no footer', () => {
    const { root } = mount(modelOf({ lines: null }));

    expect(root.findAll((node) => (node.props['accessibilityState'] as { busy?: boolean } | undefined)?.busy === true).length).toBeGreaterThan(0);
    expect(textContent(root).join('|')).not.toContain('Add 0');
  });

  it('groups ingredients under their aisle with a count and lists every one', () => {
    const { root } = mount(modelOf());

    const texts = textContent(root);
    expect(texts).toEqual(expect.arrayContaining([`${t().mealPlan.aisles.produce} · 1`, `${t().mealPlan.aisles.dairy} · 1`, `${t().mealPlan.aisles.spices} · 1`]));
    expect(texts.join('|')).not.toContain(`${t().mealPlan.aisles.bakery} ·`);
  });

  it('counts the ticked items on the button and submits them', () => {
    const { root, model } = mount(modelOf());

    pressByText(root, t().mealPlan.addItems.replace('{n}', '2'));

    expect(model.submit).toHaveBeenCalledTimes(1);
  });

  it('offers "Select all" while some are unticked, and "Clear all" once every one is ticked', () => {
    const some = mount(modelOf());
    pressByText(some.root, t().mealPlan.selectAll);
    expect(some.model.selectAll).toHaveBeenCalledTimes(1);

    const all = mount(modelOf({ selected: new Set(['tomato', 'egg', 'salt']) }));
    pressByText(all.root, t().mealPlan.clearAll);
    expect(all.model.clearAll).toHaveBeenCalledTimes(1);
  });

  it('disables "Add" at zero ticked items', () => {
    const { root } = mount(modelOf({ selected: new Set() }));

    const button = root.findAll((node) => node.props['accessibilityLabel'] === t().mealPlan.addItems.replace('{n}', '0') && typeof node.props['onPress'] === 'function')[0];
    expect((button?.props['accessibilityState'] as { disabled?: boolean } | undefined)?.disabled).toBe(true);
  });

  it('toggles an ingredient from its row', () => {
    const { root, model } = mount(modelOf());

    const row = root.findAll((node) => node.props['accessibilityRole'] === 'checkbox' && typeof node.props['onPress'] === 'function')[0];
    (row?.props['onPress'] as () => void)();

    expect(model.toggle).toHaveBeenCalledTimes(1);
  });

  it('says there is nothing to buy for a week with no ingredients, with no action buttons', () => {
    const { root } = mount(modelOf({ lines: [], selected: new Set() }));

    expect(textContent(root)).toContain(t().mealPlan.shopEmpty);
    expect(textContent(root)).not.toContain(t().mealPlan.selectAll);
  });

  it('shows the failure and lets the user try again', () => {
    const { root, model } = mount(modelOf({ lines: null, failure: new NetworkFailure() }));

    pressByLabel(root, t().mealPlan.tryAgain);

    expect(model.retry).toHaveBeenCalledTimes(1);
  });
});
