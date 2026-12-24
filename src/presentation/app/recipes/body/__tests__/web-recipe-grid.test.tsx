/**
 * Behavior tests for the web recipe grid's loading branch.
 *
 * The regression under test: a sort/filter change must NOT blank the page. The
 * grid keeps its section head (title + sort/filter controls) mounted and shows
 * shimmer cards in the grid area while `isLoading` — instead of collapsing to
 * the empty state or unmounting. With an empty `recipes` list we can assert the
 * branch purely from rendered text, without rendering real recipe cards (which
 * would pull in author/store data).
 *
 * Icons are stubbed to plain text so query helpers don't trip on the native mock.
 */

import {
  renderComponent,
  textContent,
  allByTestId,
  pressByLabel,
} from '@presentation/base/test-support/render-component';
import type { RenderResult } from '@presentation/base/test-support/render-result';
import { WebRecipeGrid } from '@presentation/app/recipes/body/web-recipe-grid';
import type { WebRecipeGridProps } from '@presentation/app/recipes/body/web-recipe-grid';
import { t } from '@presentation/i18n';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { recipeSummaryOf as recipeOf } from '@application/__fixtures__/recipe-summary-of';

jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});

// The real SkeletonCard runs an infinite shimmer animation whose timer leaks
// past the test. We only assert that shimmer (not the empty state) is shown
// while loading, so a static stand-in is enough.
jest.mock('@presentation/base/widgets/cards/skeleton-card', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SkeletonCard: (): React.JSX.Element => <Text>skeleton-card</Text> };
});

jest.mock('@presentation/base/widgets/cards/web-recipe-list-item', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { WebRecipeListItem: ({ recipe }: { recipe: { name: string } }): React.JSX.Element => <Text>{`card:${recipe.name}`}</Text> };
});

const baseProps: WebRecipeGridProps = {
  recipes: [],
  total: undefined,
  query: '',
  onCreateWithAi: jest.fn(),
  isSearching: false,
  activeCuisineLabel: null,
  sortBy: 'popular',
  onChangeSort: jest.fn(),
  onOpenFilter: jest.fn(),
  activeFilterCount: 0,
  activeDifficulty: null,
  onDifficultyChange: jest.fn(),
  gridColumns: 3,
  gridCellMaxWidth: 320,
  isLoading: false,
  isRefreshing: false,
  onOpenRecipe: jest.fn(),
  onToggleSave: jest.fn(),
};

const renderGrid = (overrides: Partial<WebRecipeGridProps> = {}): RenderResult =>
  renderComponent(<WebRecipeGrid {...baseProps} {...overrides} />);

describe('WebRecipeGrid — loading', () => {
  it('keeps the section head title and hides the empty state while loading', () => {
    const texts = textContent(renderGrid({ isLoading: true }).root);

    // Page chrome stays mounted…
    expect(texts).toContain(t().recipes.webAllRecipes);
    // …the grid shimmers…
    expect(texts).toContain('skeleton-card');
    // …instead of showing the empty state.
    expect(texts).not.toContain(t().recipes.webEmptyBody);
    expect(texts).not.toContain(t().recipes.noResults);
  });

  it('shows the empty state (not shimmer) when not loading with zero results', () => {
    const texts = textContent(renderGrid({ isLoading: false }).root);

    expect(texts).toContain(t().recipes.webAllRecipes);
    expect(texts).toContain(t().recipes.noResults);
    expect(texts).toContain(t().recipes.webEmptyBody);
  });
});

describe('WebRecipeGrid — background refresh indicator', () => {
  it('shows a subtle inline spinner (not the full skeleton) while refreshing an already-loaded list', () => {
    const { root } = renderGrid({ isLoading: false, isRefreshing: true });

    // `ActivityIndicator` forwards `testID` to more than one internal node, so
    // assert presence rather than an exact count.
    expect(allByTestId(root, 'web-recipe-grid-refresh-indicator').length).toBeGreaterThan(0);
    // Section head + (empty-state) chrome stay mounted — no shimmer replaces them.
    expect(textContent(root)).not.toContain('skeleton-card');
    expect(textContent(root)).toContain(t().recipes.webAllRecipes);
  });

  it('hides the spinner when not refreshing', () => {
    const { root } = renderGrid({ isRefreshing: false });

    expect(allByTestId(root, 'web-recipe-grid-refresh-indicator')).toHaveLength(0);
  });
});

/** The web heading said "30 recipes" — the first page — over a feed of 48. */
describe('WebRecipeGrid — the recipe count', () => {
  it('shows the server total, not the number of recipes loaded so far', () => {
    const { root } = renderComponent(
      <WebRecipeGrid {...baseProps} recipes={[]} total={48} isLoading={false} />,
    );

    expect(textContent(root).some((line) => line.includes('48'))).toBe(true);
  });
});

describe('WebRecipeGrid — what the heading says', () => {
  it.each([
    ['searching', { isSearching: true }, t().recipes.webSearchResults],
    ['filtered to a cuisine', { activeCuisineLabel: 'Turkish' }, t().recipes.webCuisineRecipes.replace('{cuisine}', 'Turkish')],
    ['unfiltered', {}, t().recipes.webAllRecipes],
  ])('is titled for the view when %s', (_name, overrides, title) => {
    expect(textContent(renderGrid(overrides).root)).toContain(title);
  });

  it('puts the search above the cuisine when both apply', () => {
    const texts = textContent(renderGrid({ isSearching: true, activeCuisineLabel: 'Turkish' }).root);

    expect(texts).toContain(t().recipes.webSearchResults);
    expect(texts).not.toContain(t().recipes.webCuisineRecipes.replace('{cuisine}', 'Turkish'));
  });
});

describe('WebRecipeGrid — controls', () => {
  it('filters by difficulty from the segmented control, "All" clearing it', () => {
    const onDifficultyChange = jest.fn();
    const { root } = renderGrid({ onDifficultyChange, activeDifficulty: 'EASY' as WebRecipeGridProps['activeDifficulty'] });

    pressByLabel(root, t().recipes.difficultyAll);
    pressByLabel(root, difficultyLabel(t(), 'MEDIUM'));

    expect(onDifficultyChange).toHaveBeenNthCalledWith(1, null);
    expect(onDifficultyChange).toHaveBeenNthCalledWith(2, 'MEDIUM');
  });

  it('shows how many filters are on the filter button, and none when there are none', () => {
    const none = textContent(renderGrid({ activeFilterCount: 0 }).root);
    const some = textContent(renderGrid({ activeFilterCount: 3 }).root);

    expect(none).not.toContain('3');
    expect(some).toContain('3');
  });

  it('opens the filter sheet', () => {
    const onOpenFilter = jest.fn();
    const { root } = renderGrid({ onOpenFilter });

    pressByLabel(root, t().recipes.filter);

    expect(onOpenFilter).toHaveBeenCalledTimes(1);
  });
});

describe('WebRecipeGrid — the cards', () => {
  it.each([[1], [3]])('draws every recipe in a %i-column grid', (gridColumns) => {
    const { root } = renderGrid({ recipes: [recipeOf('a'), recipeOf('b')], gridColumns });

    expect(textContent(root)).toEqual(expect.arrayContaining(['card:Recipe a', 'card:Recipe b']));
  });
});

