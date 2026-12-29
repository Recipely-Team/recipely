/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: { recipeId?: unknown; step?: unknown } = { recipeId: 'soup' };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));
let mockCookState: unknown = null;
jest.mock('@presentation/app/recipes/[recipeId]/cook/hooks/use-cook-recipe', () => ({ useCookRecipe: () => mockCookState }));
const mockOffer = { finish: jest.fn() };
jest.mock('@presentation/app/recipes/[recipeId]/cook/hooks/use-cooked-photo-offer', () => ({ useCookedPhotoOffer: () => mockOffer }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { configurePortionChoiceStore } from '@application/recipes/cooking/portion-choice-store';
import { configureStepProgressStore } from '@application/recipes/cooking/step-progress-store';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { CookRecipeStatus } from '@presentation/app/recipes/[recipeId]/cook/model/cook-recipe-status';
import { useCookMode } from '@presentation/app/recipes/[recipeId]/cook/hooks/use-cook-mode';

const SOUP = recipeEntityOf({
  id: 'soup',
  name: 'Mercimek Çorbası',
  servings: 2,
  ingredients: ['1 su bardağı mercimek'],
  instructions: ['Mercimeği yıka', 'Kısık ateşte 20 dakika pişir', 'Servis et'],
});

const mount = () => {
  const stepProgressStore = configureStepProgressStore();
  const load = jest.fn(async () => undefined);
  const recipeDetailStore = createStore(() => ({ byId: {}, load }));
  const portionChoiceStore = configurePortionChoiceStore();
  const hook = renderHookIn(useCookMode, { stepProgressStore, recipeDetailStore, portionChoiceStore } as unknown as Partial<ApplicationStores>);
  return { hook, stepProgressStore, load };
};

describe('useCookMode', () => {
  describe('the lock-screen card', () => {
    it('follows a step taken there, ticks the steps passed, and is told every step taken here', () => {
      const { hook, stepProgressStore } = mount();
      expect(cookingSessionStore.getState().session).toMatchObject({ recipeId: 'soup', stepIndex: 0 });

      act(() => cookingSessionStore.getState().moveTo('soup', 2));
      expect(hook.current.navigation.index).toBe(2);
      expect(stepProgressStore.getState().byRecipe['soup']).toEqual([true, true]);

      act(() => hook.current.onPrevious());
      expect(cookingSessionStore.getState().session?.stepIndex).toBe(1);
    });

    it('goes back without ticking anything', () => {
      mockParams = { recipeId: 'soup', step: '3' };
      const { hook, stepProgressStore } = mount();
      expect(hook.current.navigation.index).toBe(2);

      act(() => cookingSessionStore.getState().moveTo('soup', 1));

      expect(hook.current.navigation.index).toBe(1);
      expect(stepProgressStore.getState().byRecipe['soup']).toBeUndefined();
    });

    it('opens on the first step when the address asks for nonsense', () => {
      mockParams = { recipeId: 'soup', step: 'x' };

      expect(mount().hook.current.navigation.index).toBe(0);
    });

    it('ends the session when cooking mode closes', () => {
      const { hook } = mount();

      hook.unmount();

      expect(cookingSessionStore.getState().session).toBeNull();
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { recipeId: 'soup' };
    mockCookState = { status: CookRecipeStatus.Ready, recipe: SOUP };
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('a recipe that is ready', () => {
    it('starts on the first step with the recipe name, steps and scaled ingredients', () => {
      const { hook } = mount();

      expect(hook.current).toMatchObject({
        recipeId: 'soup',
        recipeName: 'Mercimek Çorbası',
        steps: SOUP.instructions,
        currentStep: 'Mercimeği yıka',
        stepMinutes: null,
        ingredients: ['1 su bardağı mercimek'],
      });
      expect(hook.current.navigation.index).toBe(0);
    });

    it('reads the minutes out of a step that names a duration', () => {
      const { hook } = mount();

      act(() => hook.current.onNext());

      expect(hook.current.currentStep).toBe('Kısık ateşte 20 dakika pişir');
      expect(hook.current.stepMinutes).toBe(20);
    });

    it('marks the step done and moves on with Next, and finishes after the last step', () => {
      const { hook, stepProgressStore } = mount();

      act(() => hook.current.onNext());
      act(() => hook.current.onNext());
      expect(mockOffer.finish).not.toHaveBeenCalled();
      act(() => hook.current.onNext());

      expect(stepProgressStore.getState().byRecipe['soup']).toEqual([true, true, true]);
      expect(hook.current.navigation.isLast).toBe(true);
      expect(mockOffer.finish).toHaveBeenCalledTimes(1);
    });

    it('lets a step be ticked and unticked by hand', () => {
      const { hook } = mount();

      act(() => hook.current.onToggleStep(1));
      expect(hook.current.completedSteps[1]).toBe(true);
      expect(hook.current.completedSteps[0]).not.toBe(true);
      act(() => hook.current.onToggleStep(1));
      expect(hook.current.completedSteps[1]).toBe(false);
    });

    it('swipes forward and back, and stays put at either end', () => {
      const { hook } = mount();

      act(() => hook.current.onSwipe(-1));
      expect(hook.current.navigation.index).toBe(0);
      act(() => hook.current.onSwipe(1));
      act(() => hook.current.onSwipe(1));
      act(() => hook.current.onSwipe(1));
      expect(hook.current.navigation.index).toBe(2);
      act(() => hook.current.onSwipe(-1));
      expect(hook.current.navigation.index).toBe(1);
      act(() => hook.current.onPrevious());
      expect(hook.current.navigation.index).toBe(0);
    });

    it('opens and closes the ingredients sheet', () => {
      const { hook } = mount();

      act(() => hook.current.openIngredients());
      expect(hook.current.isIngredientsOpen).toBe(true);
      act(() => hook.current.closeIngredients());
      expect(hook.current.isIngredientsOpen).toBe(false);
    });
  });

  describe('a recipe that is not ready', () => {
    it('has no name, steps or minutes while it loads', () => {
      mockCookState = { status: CookRecipeStatus.Loading };

      const { hook } = mount();

      expect(hook.current).toMatchObject({ recipeName: '', steps: [], currentStep: '', stepMinutes: null, ingredients: [] });
      expect(hook.current.completedSteps).toEqual([]);
    });

    it('does nothing on Next when the recipe has no steps, and does not finish', () => {
      mockCookState = { status: CookRecipeStatus.Empty, recipe: recipeEntityOf({ id: 'soup', instructions: [] }) };

      const { hook, stepProgressStore } = mount();
      act(() => hook.current.onNext());

      expect(stepProgressStore.getState().byRecipe).toEqual({});
      expect(mockOffer.finish).not.toHaveBeenCalled();
    });

    it('retries loading the recipe', () => {
      mockCookState = { status: CookRecipeStatus.Error };

      const { hook, load } = mount();
      hook.current.onRetry();

      expect(load).toHaveBeenCalledWith('soup');
    });
  });

  it('has no recipe id when the route carries none, instead of looking up "undefined"', () => {
    mockParams = {};
    mockCookState = { status: CookRecipeStatus.Loading };

    expect(mount().hook.current.recipeId).toBe('');
  });

  it('leaves the way it came, or opens the recipe page when it was opened cold', () => {
    const { hook } = mount();

    hook.current.onExit();
    expect(mockRouter.back).toHaveBeenCalled();

    mockRouter.canGoBack.mockReturnValue(false);
    hook.current.onExit();
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipeDetail('soup'));
  });
});
