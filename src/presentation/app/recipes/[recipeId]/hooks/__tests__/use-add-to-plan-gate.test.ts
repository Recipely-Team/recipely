/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/recipes/soup' }));
const mockGate = { promptVisible: false, promptMessage: undefined as string | undefined, requestGate: jest.fn((run: () => void) => run()), closePrompt: jest.fn() };
jest.mock('@presentation/base/hooks/auth/use-guest-gate', () => ({ useGuestGate: () => mockGate }));
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => 'u1' }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAddToPlan } from '@presentation/app/recipes/[recipeId]/hooks/use-add-to-plan';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const mount = (recipe = recipeEntityOf({ id: 'soup', name: 'Mercimek Çorbası', category: 'SOUP' }), enabled: boolean | null = true) => {
  const checkEnabled = jest.fn(async () => undefined);
  const mealPlanStore = createStore(() => ({ enabled, checkEnabled }));
  const hook = renderHookIn(() => useAddToPlan(recipe), { mealPlanStore } as unknown as Partial<ApplicationStores>);
  return { hook, checkEnabled };
};

describe('useAddToPlan', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGate.requestGate.mockImplementation((run: () => void) => run());
  });

  it('asks whether the planner is switched on when the page opens, and hides the button until it says so', () => {
    const on = mount();
    const unknown = mount(undefined, null);

    expect(on.checkEnabled).toHaveBeenCalledTimes(1);
    expect(on.hook.current.enabled).toBe(true);
    expect(unknown.hook.current.enabled).toBe(false);
  });

  it('opens the planner on this recipe, for today, with its cover and calories', () => {
    const recipe = recipeEntityOf({ id: 'soup', name: 'Mercimek Çorbası', image: 'https://img/soup.jpg', caloriesPerServing: 180 });
    const { hook } = mount(recipe);

    act(() => hook.current.open());

    expect(hook.current.request).toMatchObject({
      recipe: { id: 'soup', name: 'Mercimek Çorbası', imageUrl: 'https://img/soup.jpg', caloriesPerServing: 180 },
      date: CalendarDate.of(2026, 6, 15),
      meal: null,
    });
  });

  it('leaves out a missing cover and unknown calories rather than passing empty values', () => {
    const { hook } = mount(recipeEntityOf({ id: 'soup', image: '', caloriesPerServing: 0 }));

    act(() => hook.current.open());

    expect(hook.current.request?.recipe).toMatchObject({ imageUrl: null, caloriesPerServing: null });
  });

  it('opens nothing while the gate holds a guest, and closes cleanly once open', () => {
    mockGate.requestGate.mockImplementationOnce(() => undefined);
    const { hook } = mount();

    act(() => hook.current.open());
    expect(hook.current.request).toBeNull();
    act(() => hook.current.open());
    expect(hook.current.request).not.toBeNull();
    act(() => hook.current.close());

    expect(hook.current.request).toBeNull();
  });

  it('opens the plan tab of the diary', () => {
    const { hook } = mount();

    hook.current.openPlan();

    expect(mockRouter.push).toHaveBeenCalledWith(`${RoutePaths.diary}?mode=plan`);
  });

  it('sends a guest to sign in and back to this recipe', () => {
    const { hook } = mount();

    hook.current.goToSignIn();

    expect(mockGate.closePrompt).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.loginWithRedirect('/recipes/soup'));
  });
});
