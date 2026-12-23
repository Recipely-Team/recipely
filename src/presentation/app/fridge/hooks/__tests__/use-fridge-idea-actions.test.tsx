/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import type { FridgeIdea } from '@domain/fridge/ideas/fridge-idea';
import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { RoutePaths } from '@presentation/base/constants';
import { useFridgeIdeaActions } from '@presentation/app/fridge/hooks/use-fridge-idea-actions';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import type { FridgeIdeasQuery } from '@presentation/app/fridge/model/ideas/fridge-ideas-query';

const idea = { title: 'Menemen', summary: 'Eggs and peppers', totalMinutes: 20, difficulty: 'EASY', uses: ['yumurta'], missing: ['biber', 'domates'] } as unknown as FridgeIdea;
const query: FridgeIdeasQuery = { ingredients: ['yumurta', 'süt'], filters: DEFAULT_FRIDGE_FILTERS };

const setup = (addFromRecipe: jest.Mock, q: FridgeIdeasQuery | null = query) => {
  const shoppingListStore = createStore(() => ({ addFromRecipe }));
  return renderHookIn(() => useFridgeIdeaActions(q), { shoppingListStore } as unknown as Partial<ApplicationStores>);
};

describe('useFridgeIdeaActions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens the create screen with a prompt naming the idea and the ingredients', () => {
    const hook = setup(jest.fn());
    hook.current.cook(idea);
    expect(mockPush).toHaveBeenCalledTimes(1);
    const target = decodeURIComponent(String(mockPush.mock.calls[0]?.[0]));
    expect(target).toContain('Menemen');
    expect(target).toContain('süt');
  });

  it('puts the diet and the time cap into the prompt when the user set them', () => {
    const hook = setup(jest.fn(), { ingredients: ['yumurta'], filters: { maxMinutes: 15 as never, diet: FridgeDiet.Vegan, servings: 4 } });
    hook.current.cook(idea);
    const target = decodeURIComponent(String(mockPush.mock.calls[0]?.[0]));
    expect(target).toContain('15');
    expect(target.toLowerCase()).toContain('vegan');
  });

  it('does nothing when cooking with no query', () => {
    const hook = setup(jest.fn(), null);
    hook.current.cook(idea);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('adds the missing items, toasts the total and offers the list', async () => {
    const add = jest.fn(async () => ok({ added: 1, merged: 1 }));
    const hook = setup(add);
    await expect(hook.current.addMissing(idea)).resolves.toBe(true);
    expect(add).toHaveBeenCalledWith(['biber', 'domates'], null);
    const [message, action] = (showSuccessToast as jest.Mock).mock.calls[0] as [string, { onRetry: () => void }];
    expect(message).toContain('2');
    action.onRetry();
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.shoppingList);
  });

  it('shows the failure and reports false when the list cannot be updated', async () => {
    const failure = new NetworkFailure();
    const hook = setup(jest.fn(async () => fail(failure)));
    await expect(hook.current.addMissing(idea)).resolves.toBe(false);
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(showSuccessToast).not.toHaveBeenCalled();
  });
});
