/**
 * The Add food sheet picks its body from the flow: product step, then detail
 * step, then the pick step; the footer shows only once there is an amount to log.
 * The flow and the steps are stand-ins that record their props — each has its own suite.
 */
import { Modal } from 'react-native';
import { act } from 'react-test-renderer';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { Servings } from '@domain/diary/entry/servings';
import { MealSlot } from '@domain/diary/meal-slot';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { StoreStatus } from '@application/store/store-status';
import { AddFoodSheet } from '@presentation/base/widgets/diary/add-food/add-food-sheet';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import type { AddFoodRequestType } from '@presentation/base/widgets/diary/add-food/request/add-food-request';
import type { AddFoodFlow } from '@presentation/base/widgets/diary/add-food/state/add-food-flow';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

let mockFlow: Partial<AddFoodFlow> = {};
const mockProps: { pick: Record<string, unknown> } = { pick: {} };

jest.mock('@presentation/base/hooks/diary/use-add-food-flow', () => ({ useAddFoodFlow: (): Partial<AddFoodFlow> => mockFlow }));
jest.mock('@presentation/base/widgets/diary/add-food/pick/add-food-pick-step', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    AddFoodPickStep: (props: Record<string, unknown>): React.JSX.Element => {
      mockProps.pick = props;
      return <Text>pick-step</Text>;
    },
  };
});
jest.mock('@presentation/base/widgets/diary/add-food/detail/add-food-detail-step', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { AddFoodDetailStep: (): React.JSX.Element => <Text>detail-step</Text> };
});
jest.mock('@presentation/base/widgets/diary/add-food/product/add-food-product-step', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { AddFoodProductStep: (): React.JSX.Element => <Text>product-step</Text> };
});

const date = CalendarDate.of(2026, 10, 12);
const pickRequest = (extra: { query?: string; mealText?: string } = {}): AddFoodRequestType => ({ kind: AddFoodRequestKind.Pick, date, meal: MealSlot.Lunch, ...extra });
const food = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300 }), recipeId: 'r1', imageUrl: null });

const flowOf = (overrides: Partial<AddFoodFlow> = {}): Partial<AddFoodFlow> => ({
  date,
  meal: MealSlot.Lunch,
  isEdit: false,
  isSubmitting: false,
  canGoBack: false,
  food: null,
  servings: Servings.one(),
  product: null,
  footerCalories: null,
  submit: jest.fn().mockResolvedValue(undefined),
  remove: jest.fn().mockResolvedValue(undefined),
  submitQuickAdd: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});

const mount = (flow: Partial<AddFoodFlow>, request: AddFoodRequestType | null = pickRequest()) => {
  mockFlow = flow;
  const onClose = jest.fn();
  const { root } = renderComponent(<AddFoodSheet request={request} onClose={onClose} />);
  return { root, onClose };
};

describe('AddFoodSheet', () => {
  it('opens on the pick step, titled "Add food", with no footer yet', () => {
    const { root } = mount(flowOf());

    const texts = textContent(root);
    expect(texts).toContain('pick-step');
    expect(texts).toContain(t().diary.addFood);
    expect(texts.some((text) => text.includes(t().diary.addToDiaryKcal.split('{k}')[0] ?? ''))).toBe(false);
  });

  it('hands the pick step the query and meal text the request carried', () => {
    mount(flowOf(), pickRequest({ query: 'pilav', mealText: 'iki yumurta' }));

    expect(mockProps.pick['initialQuery']).toBe('pilav');
    expect(mockProps.pick['initialMealText']).toBe('iki yumurta');
  });

  it('does not send the same meal to the AI again after a look at a food', () => {
    mount(flowOf({ choose: jest.fn() }), pickRequest({ query: 'pilav', mealText: 'iki yumurta' }));
    act(() => (mockProps.pick['onChoose'] as (chosen: unknown) => void)({}));

    expect(mockProps.pick['initialMealText']).toBeNull();
    expect(mockProps.pick['initialQuery']).toBe('pilav');
  });

  it('opens the pick step empty when the request has no query', () => {
    mount(flowOf(), pickRequest());

    expect(mockProps.pick['initialQuery']).toBe('');
    expect(mockProps.pick['initialMealText']).toBeNull();
  });

  it('opens the pick step empty for a request that is not a pick, or none', () => {
    mount(flowOf(), null);

    expect(mockProps.pick['initialQuery']).toBe('');
    expect(mockProps.pick['initialMealText']).toBeNull();
  });

  it('shows the detail step once a food is chosen, with the add button naming its kcal', () => {
    const { root } = mount(flowOf({ food, footerCalories: 460 }));

    const texts = textContent(root);
    expect(texts).toContain('detail-step');
    expect(texts).not.toContain('pick-step');
    expect(texts).toContain(t().diary.addToDiaryKcal.replace('{k}', '460'));
  });

  it('shows the product step ahead of the detail step', () => {
    const { root } = mount(flowOf({ food, product: { status: StoreStatus.Loading }, footerCalories: 100 }));

    expect(textContent(root)).toContain('product-step');
    expect(textContent(root)).not.toContain('detail-step');
  });

  it('submits the chosen amount from the footer', () => {
    const flow = flowOf({ food, footerCalories: 460 });
    const { root } = mount(flow);

    pressByText(root, t().diary.addToDiaryKcal.replace('{k}', '460'));

    expect(flow.submit).toHaveBeenCalledTimes(1);
  });

  it('titles an entry being edited "Edit food" and removes it from the footer', () => {
    const flow = flowOf({ food, isEdit: true, footerCalories: 460 });
    const { root } = mount(flow);

    expect(textContent(root)).toContain(t().diary.editFood);
    pressByText(root, t().diary.remove);
    expect(flow.remove).toHaveBeenCalledTimes(1);
  });

  it('logs a quick-add food from the pick step on the chosen meal', () => {
    const flow = flowOf();
    mount(flow);

    (mockProps.pick['onQuickAdd'] as (food: LoggableFood, meal: string) => void)(food, MealSlot.Dinner);

    expect(flow.submitQuickAdd).toHaveBeenCalledWith(food, MealSlot.Dinner);
  });

  it('asks its owner to close when the system dismisses the dialog', () => {
    const { root, onClose } = mount(flowOf());

    (root.findByType(Modal).props['onRequestClose'] as () => void)();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
