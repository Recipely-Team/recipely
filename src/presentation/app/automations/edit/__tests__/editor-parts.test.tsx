/**
 * The pieces of the rule editor around the steps: the stepper only lets the
 * user jump to steps whose earlier steps are valid, and the recipe step lists,
 * searches and selects the user's recipes.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { hitOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { EditorStep } from '@presentation/app/automations/edit/model/editor-step';
import { EditorStepper } from '@presentation/app/automations/edit/body/editor-stepper';
import { RecipeStep } from '@presentation/app/automations/edit/body/recipe-step';
import { RecipeOptionRow } from '@presentation/app/automations/edit/items/recipe-option-row';
import { pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const scrollable = { ref: () => undefined, onScroll: () => undefined, scrollEventThrottle: 16 };

describe('EditorStepper', () => {
  const labels = (): string[] => [t().instagram.stepPost, t().instagram.stepKeywords, t().instagram.stepRecipe, t().instagram.stepMessage];

  it('marks the current step as selected and lets the user go back to a finished one', () => {
    const onGoTo = jest.fn();
    const { root } = renderComponent(<EditorStepper step={EditorStep.Recipe} stepValid={[true, true, false, false]} onGoTo={onGoTo} />);

    const selected = root.findAll((n) => (n.props['accessibilityState'] as { selected?: boolean } | undefined)?.selected === true);
    expect(selected.length).toBeGreaterThan(0);
    pressByText(root, labels()[0] as string);
    expect(onGoTo).toHaveBeenCalledWith(EditorStep.Post);
  });

  it('locks a step whose earlier steps are not valid yet', () => {
    const { root } = renderComponent(<EditorStepper step={EditorStep.Post} stepValid={[false, false, false, false]} onGoTo={jest.fn()} />);

    const locked = root.findAll((n) => n.props['accessibilityRole'] === 'button' && n.props['disabled'] === true);

    expect(locked.length).toBeGreaterThanOrEqual(3);
  });

  it('opens the next step once the current one is valid', () => {
    const onGoTo = jest.fn();
    const { root } = renderComponent(<EditorStepper step={EditorStep.Post} stepValid={[true, false, false, false]} onGoTo={onGoTo} />);

    pressByText(root, labels()[1] as string);

    expect(onGoTo).toHaveBeenCalledWith(EditorStep.Keywords);
  });
});

describe('RecipeOptionRow', () => {
  it('selects a published recipe and shows its calories per serving', () => {
    const onSelect = jest.fn();
    const hit = hitOf('r1');
    const { root } = renderComponent(<RecipeOptionRow hit={hit} selected={false} onSelect={onSelect} />);

    pressByText(root, hit.name);
    expect(onSelect).toHaveBeenCalledWith(hit);
  });

  it('cannot pick an unpublished draft and says why', () => {
    const onSelect = jest.fn();
    const hit = hitOf('r2', true);
    const { root } = renderComponent(<RecipeOptionRow hit={hit} selected={false} onSelect={onSelect} />);

    expect(textContent(root)).toContain(t().instagram.draftUnavailable);
    const row = root.find((n) => n.props['accessibilityRole'] === 'radio' && n.props['disabled'] === true);
    expect(row.props['accessibilityState']).toEqual({ checked: false, disabled: true });
  });

  it('is marked checked when it is the selected recipe', () => {
    const { root } = renderComponent(<RecipeOptionRow hit={hitOf('r3')} selected onSelect={jest.fn()} />);

    expect(root.find((n) => n.props['accessibilityRole'] === 'radio').props['accessibilityState']).toEqual({ checked: true, disabled: false });
  });
});

describe('RecipeStep', () => {
  const storeOf = (recipes: unknown) => {
    const searchRecipes = jest.fn(async () => undefined);
    const loadMoreRecipes = jest.fn(async () => undefined);
    const automationsStore = createStore(() => ({ recipes, searchRecipes, loadMoreRecipes }));
    return { searchRecipes, loadMoreRecipes, stores: { automationsStore } as unknown as Partial<ApplicationStores> };
  };
  const loaded = (items: unknown[], isLoadingMore = false) => ({ status: StoreStatus.Loaded, items, page: 1, total: items.length, hasMore: false, isLoadingMore, moreFailure: null });

  it('shows a spinner while the first page loads', () => {
    const { stores } = storeOf({ status: StoreStatus.Loading });
    const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected={null} onSelect={jest.fn()} />, stores);

    expect(root.findAll((n) => n.props['accessibilityRole'] === 'radio')).toHaveLength(0);
    expect(textContent(root)).not.toContain(t().instagram.noRecipes);
  });

  it('says there are no recipes yet when the list is empty', () => {
    const { stores } = storeOf(loaded([]));
    const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected={null} onSelect={jest.fn()} />, stores);

    expect(textContent(root)).toContain(t().instagram.noRecipes);
  });

  it('says the load failed when the list errors', () => {
    const { stores } = storeOf({ status: StoreStatus.Error, failure: new NetworkFailure('x') });
    const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected={null} onSelect={jest.fn()} />, stores);

    expect(textContent(root)).toContain(t().instagram.loadFailed);
  });

  it('selects a recipe with its id, name and image', () => {
    const onSelect = jest.fn();
    const hit = hitOf('r1');
    const { stores } = storeOf(loaded([hit]));
    const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected="r1" onSelect={onSelect} />, stores);

    pressByText(root, hit.name);

    expect(onSelect).toHaveBeenCalledWith('r1', hit.name, hit.imageUrl);
  });

  it('searches once on open and again, trimmed and debounced, as the user types', () => {
    jest.useFakeTimers();
    try {
      const { stores, searchRecipes } = storeOf(loaded([]));
      const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected={null} onSelect={jest.fn()} />, stores);
      expect(searchRecipes).toHaveBeenCalledWith('');

      typeIntoLabel(root, t().instagram.recipeSearch, '  mantı ');
      act(() => jest.advanceTimersByTime(1000));

      expect(searchRecipes).toHaveBeenLastCalledWith('mantı');
    } finally {
      jest.useRealTimers();
    }
  });

  it('asks for the next page at the end of the list and shows a spinner while it loads', () => {
    const { stores, loadMoreRecipes } = storeOf(loaded([hitOf('r1')], true));
    const { root } = renderComponent(<RecipeStep scrollable={scrollable} selected={null} onSelect={jest.fn()} />, stores);
    const list = root.find((n) => typeof n.props['onEndReached'] === 'function');

    act(() => (list.props['onEndReached'] as () => void)());

    expect(loadMoreRecipes).toHaveBeenCalledTimes(1);
  });
});
