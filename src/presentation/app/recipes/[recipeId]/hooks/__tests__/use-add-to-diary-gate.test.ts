/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/recipes/soup' }));
const mockGate = { promptVisible: false, promptMessage: undefined as string | undefined, requestGate: jest.fn((run: () => void) => run()), closePrompt: jest.fn() };
jest.mock('@presentation/base/hooks/auth/use-guest-gate', () => ({ useGuestGate: () => mockGate }));
let mockUserId: string | null = 'u1';
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => mockUserId }));
const mockLogFood = jest.fn();
jest.mock('@presentation/base/hooks/diary/use-assistant-log-food', () => ({ useAssistantLogFood: (args: unknown) => mockLogFood(args) }));

import { act } from 'react-test-renderer';
import { fail, ok } from '@core/result/result-helpers';
import { ValidationFailure } from '@core/failure';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAddToDiary } from '@presentation/app/recipes/[recipeId]/hooks/use-add-to-diary';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const FOOD = { name: 'Mercimek Çorbası' };
const RECIPE = recipeEntityOf({ id: 'soup' });

const mount = (isLoggable = true) => {
  const execute = jest.fn(() => (isLoggable ? ok(FOOD) : fail(new ValidationFailure('no nutrition'))));
  const hook = renderHookIn(() => useAddToDiary(RECIPE), { buildLoggableFoodFromRecipe: { execute } } as unknown as Partial<ApplicationStores>);
  return { hook, execute };
};

describe('useAddToDiary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserId = 'u1';
    mockGate.requestGate.mockImplementation((run: () => void) => run());
  });

  it('opens the add-food sheet on this recipe, for today, through the guest gate', () => {
    const { hook } = mount();

    act(() => hook.current.open());

    expect(hook.current.request).toEqual({ kind: AddFoodRequestKind.Food, date: CalendarDate.of(2026, 6, 15), meal: null, food: FOOD });
  });

  it('closes the sheet again', () => {
    const { hook } = mount();
    act(() => hook.current.open());

    act(() => hook.current.close());

    expect(hook.current.request).toBeNull();
  });

  it('opens nothing for a recipe that cannot be logged as food', () => {
    const { hook } = mount(false);

    act(() => hook.current.open());

    expect(hook.current.food).toBeNull();
    expect(hook.current.request).toBeNull();
    expect(mockGate.requestGate).not.toHaveBeenCalled();
  });

  it('opens nothing while the gate holds a guest', () => {
    mockGate.requestGate.mockImplementation(() => undefined);
    const { hook } = mount();

    act(() => hook.current.open());

    expect(hook.current.request).toBeNull();
  });

  it('lets the assistant log this recipe, and tells it whether anyone is signed in', () => {
    mockUserId = null;
    mount();

    expect(mockLogFood).toHaveBeenCalledWith(expect.objectContaining({ openRecipeFood: FOOD, signedIn: false }));
    expect((mockLogFood.mock.calls[0]?.[0] as { defaultDate: () => CalendarDate }).defaultDate()).toEqual(CalendarDate.of(2026, 6, 15));
  });

  it('has nothing to do once the assistant has logged the recipe, since the diary sheet is not open', () => {
    mount();

    const args = mockLogFood.mock.calls[0]?.[0] as { onLogged: () => void };

    expect(args.onLogged()).toBeUndefined();
  });

  it('opens the diary', () => {
    const { hook } = mount();

    hook.current.openDiary();

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.diary);
  });

  it('sends a guest to sign in and back to this recipe', () => {
    const { hook } = mount();

    hook.current.goToSignIn();

    expect(mockGate.closePrompt).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.loginWithRedirect('/recipes/soup'));
  });
});
