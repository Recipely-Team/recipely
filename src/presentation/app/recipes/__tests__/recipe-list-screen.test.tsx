/**
 * Wiring tests for the recipe-list screen: what it tells the voice assistant
 * about the feed (a numbered roster, plus the hero rows only while the hero is
 * on screen) and which filter surface opens for which layout.
 *
 * The view model, the body and the sheets are stand-ins that record their props:
 * each has its own suite, so this one pins only what the screen decides.
 */

import { createStore } from 'zustand/vanilla';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { StoreStatus } from '@application/store/store-status';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import type { UseRecipeListResult } from '@presentation/app/recipes/model/use-recipe-list-result';
import { RecipeListScreen } from '@presentation/app/recipes/index';
import { RecipeSheet } from '@presentation/app/recipes/model/recipe-sheet';
import { emptyFilters } from '@presentation/app/recipes/model/filtering/ui-filter-defaults';

let mockVm: Partial<UseRecipeListResult> = {};
const mockContent: { content: () => string; reading: () => string; recipes: readonly { name: string }[] } = {
  content: () => '',
  reading: () => '',
  recipes: [],
};
const mockFilterProps: { mobile: Record<string, unknown>; web: Record<string, unknown>; prompt: Record<string, unknown>; offer: Record<string, unknown> } = {
  mobile: {},
  web: {},
  prompt: {},
  offer: {},
};

jest.mock('@presentation/app/recipes/hooks/use-recipe-list', () => ({
  useRecipeList: (): Partial<UseRecipeListResult> => mockVm,
}));
jest.mock('@presentation/app/recipes/hooks/use-assistant-feed-actions', () => ({ useAssistantFeedActions: jest.fn() }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-scroll', () => ({ useAssistantScroll: jest.fn() }));
jest.mock('@presentation/base/hooks/assistant/use-assistant-screen-content', () => ({
  useAssistantScreenContent: (describe: () => string): void => {
    mockContent.content = describe;
  },
}));
jest.mock('@presentation/base/hooks/assistant/use-assistant-screen-reading', () => ({
  useAssistantScreenReading: (describe: () => string): void => {
    mockContent.reading = describe;
  },
}));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-list-recipe-actions', () => ({
  useAssistantListRecipeActions: (recipes: readonly { name: string }[]): void => {
    mockContent.recipes = recipes;
  },
}));
jest.mock('@presentation/app/recipes/body/recipe-list-body', () => ({ RecipeListBody: (): null => null }));
jest.mock('@presentation/app/recipes/sheets/mobile-filter-sheet', () => ({
  MobileFilterSheet: (props: Record<string, unknown>): null => {
    mockFilterProps.mobile = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/sheets/web-filter-modal', () => ({
  WebFilterModal: (props: Record<string, unknown>): null => {
    mockFilterProps.web = props;
    return null;
  },
}));
jest.mock('@presentation/base/widgets/sheets/sign-in-prompt-sheet', () => ({
  SignInPromptSheet: (props: Record<string, unknown>): null => {
    mockFilterProps.prompt = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/sheets/reminders-offer-sheet', () => ({
  RemindersOfferSheet: (props: Record<string, unknown>): null => {
    mockFilterProps.offer = props;
    return null;
  },
}));

const names = ['Pasta', 'Soup'];
const grid = names.map((name) => recipeSummaryOf(name.toLowerCase(), name));
const hero = ['Çiğ Köfte', 'Baklava', 'Mantı', 'Lahmacun'].map((name) => recipeSummaryOf(name, name));

const trendingStoreOf = (recipes: typeof hero) =>
  createStore(() => ({ state: { status: StoreStatus.Loaded, recipes } }));

const loadedVm = (overrides: Partial<UseRecipeListResult> = {}): Partial<UseRecipeListResult> => ({
  state: { status: StoreStatus.Loaded, query: '', recipes: grid, page: 1, hasMore: false } as UseRecipeListResult['state'],
  recipes: grid,
  isExpanded: false,
  isSearching: false,
  isReloadingResults: false,
  hasTopNavigation: false,
  sheetOpen: null,
  promptVisible: false,
  pendingFilters: emptyFilters,
  ...overrides,
});

const mount = (vm: Partial<UseRecipeListResult>, trending = trendingStoreOf(hero)): void => {
  mockVm = vm;
  renderComponent(<RecipeListScreen />, { trendingRecipesStore: trending } as never);
};

describe('RecipeListScreen assistant description', () => {
  it('names the grid rows and no hero roster on a phone', () => {
    mount(loadedVm());

    expect(mockContent.content()).toBe('recipes=1) Pasta 2) Soup');
  });

  it('adds the three hero rows ahead of the grid on a wide layout', () => {
    mount(loadedVm({ isExpanded: true }));

    expect(mockContent.content()).toContain('featured=1) Çiğ Köfte 2) Baklava 3) Mantı');
    expect(mockContent.content()).not.toContain('Lahmacun');
    expect(mockContent.reading()).toContain('featured');
  });

  it('offers the grid recipes first, then the hero rows, for "the second one"', () => {
    mount(loadedVm({ isExpanded: true }));

    expect(mockContent.recipes.map((recipe) => recipe.name)).toEqual(['Pasta', 'Soup', 'Çiğ Köfte', 'Baklava', 'Mantı']);
  });

  it('hides the hero from the assistant while a search is showing', () => {
    mount(loadedVm({ isExpanded: true, isSearching: true }));

    expect(mockContent.content()).not.toContain('featured');
  });

  it('hides the hero while the trending list has not loaded', () => {
    const loading = createStore(() => ({ state: { status: StoreStatus.Loading } }));
    mount(loadedVm({ isExpanded: true }), loading as never);

    expect(mockContent.content()).not.toContain('featured');
  });

  it('says the list is still loading rather than empty while the feed has not loaded', () => {
    mount(loadedVm({ state: { status: StoreStatus.Loading } as UseRecipeListResult['state'], recipes: [] }));

    expect(mockContent.content()).toBe('recipes=loading');
  });

  it('says the list is loading when a filter change empties it for a reload', () => {
    mount(loadedVm({ recipes: [], isReloadingResults: true }));

    expect(mockContent.content()).toBe('recipes=loading');
  });

  it('says the load failed rather than "none" when the feed errored', () => {
    mount(loadedVm({ state: { status: StoreStatus.Error } as UseRecipeListResult['state'], recipes: [] }));

    expect(mockContent.content()).toBe('recipes=failed');
    expect(mockContent.reading()).toContain('failed');
  });

  it('says there are none when the loaded feed is genuinely empty', () => {
    mount(loadedVm({ recipes: [] }));

    expect(mockContent.content()).toBe('recipes=none');
  });
});

describe('RecipeListScreen filter surfaces', () => {
  it('opens the bottom sheet on a phone and keeps the web dialog closed', () => {
    mount(loadedVm({ sheetOpen: RecipeSheet.Filter, hasTopNavigation: false }));

    expect(mockFilterProps.mobile['visible']).toBe(true);
    expect(mockFilterProps.web['visible']).toBe(false);
  });

  it('opens the centred dialog under the top header and keeps the sheet closed', () => {
    mount(loadedVm({ sheetOpen: RecipeSheet.Filter, hasTopNavigation: true }));

    expect(mockFilterProps.mobile['visible']).toBe(false);
    expect(mockFilterProps.web['visible']).toBe(true);
  });

  it('opens neither when no sheet is requested', () => {
    mount(loadedVm());

    expect(mockFilterProps.mobile['visible']).toBe(false);
    expect(mockFilterProps.web['visible']).toBe(false);
  });

  it('tells the dialog whether the pending filters change anything', () => {
    mount(loadedVm({ hasTopNavigation: true, pendingFilters: { ...emptyFilters, categories: ['dinner'] } as never }));

    expect(mockFilterProps.web['hasActiveFilters']).toBe(true);
  });

  it('holds the reminders offer back while a sheet or the sign-in prompt is up', () => {
    mount(loadedVm());
    expect(mockFilterProps.offer['blocked']).toBe(false);

    mount(loadedVm({ promptVisible: true }));
    expect(mockFilterProps.offer['blocked']).toBe(true);

    mount(loadedVm({ sheetOpen: RecipeSheet.Filter }));
    expect(mockFilterProps.offer['blocked']).toBe(true);
  });
});
