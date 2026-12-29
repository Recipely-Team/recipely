/**
 * Regression: the web hero band left a strip of dead space under its cards
 * once the window was wide enough for three columns. Full account in
 * `docs/regressions.md`.
 *
 * `react-test-renderer` performs no layout, so these assert the rule rather
 * than the pixels — the row states no height, and the loading placeholder
 * reserves the same ratio AND the same slots as the loaded band. Each fails
 * against the version of the component it was written for.
 */

import { create } from 'zustand';
import { isString } from '@core/guards/type-guards';
import { ValueConstants } from '@core/constants';
import type { ReactTestInstance } from 'react-test-renderer';
import { act } from 'react-test-renderer';
import { setLocale } from '@presentation/i18n';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import type { ApplicationStores } from '@application/di/application-stores';
import { BREAKPOINTS } from '@presentation/base/responsive/breakpoints';
import { LayoutContext } from '@presentation/base/responsive/layout-context';
import type { LayoutContextValue } from '@presentation/base/responsive/layout-context-value';
import { OrientationType } from '@presentation/base/responsive/orientation-type';
import {
  WebHeroSection,
  WEB_HERO_ROW_TEST_ID,
  WEB_HERO_SKELETON_FEATURED_TEST_ID,
} from '@presentation/app/recipes/body/web-hero-section';
import { aspectRatios } from '@presentation/base/theme';
import { StoreStatus } from '@application/store/store-status';
import type { TrendingRecipesStore } from '@application/recipes/trending/trending-recipes-store-contract';
import type { TrendingRecipesState } from '@application/recipes/trending/trending-recipes-state';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { flatStyle } from '@presentation/base/test-support/flat-style';

// The three blocks are stood in for: this suite is about the row that holds
// them, and the real cards pull images, gradients and the favourites store.
jest.mock('@presentation/app/recipes/items/hero/web-hero-featured-card', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { WebHeroFeaturedCard: (): React.JSX.Element => <Text>featured-card</Text> };
});
jest.mock('@presentation/app/recipes/items/hero/web-hero-mini-card', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { WebHeroMiniCard: (): React.JSX.Element => <Text>mini-card</Text> };
});
jest.mock('@presentation/app/recipes/items/banners/web-ai-banner', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { WebAiBanner: (): React.JSX.Element => <Text>ai-banner</Text> };
});

/** The width the band goes three-column at — the same one `aiPanelInRow` asks about. */
const THREE_COLUMN_WIDTH = BREAKPOINTS.wide;

/** Below the width the band stacks at, and one where the AI panel wraps to its own line. */
const STACK_WIDTH_BELOW = 600;
const MID_WIDTH = 900;

const makeRecipe = (id: string): RecipeSummaryEntity => {
  const result = RecipeSummaryEntity.create({
    photoCount: 0,
    id,
    name: `Recipe ${id}`,
    image: `https://cdn.example.com/${id}.webp`,
    cuisine: CuisineKey.Italian,
    category: RecipeCategory.Dinner,
    difficulty: Difficulty.Easy,
    totalTimeMinutes: 30,
    rating: 4.5,
    moderationStatus: 'approved',
    isPublished: true,
    likeCount: 0,
    likedByMe: false,
    commentCount: 0,
    viewCount: 0,
      origin: RecipeOrigin.User,
      sourcePlatform: null,
    aiWritten: false,
  });
  if (!result.ok) throw new Error('failed to build RecipeSummaryEntity fixture');
  return result.value;
};

const makeStores = (state: TrendingRecipesState): ApplicationStores =>
  ({
    trendingRecipesStore: create<TrendingRecipesStore>(() => ({
      state,
      load: jest.fn(async () => undefined),
    })),
  }) as unknown as ApplicationStores;

const layoutAt = (width: number): LayoutContextValue => ({
  width,
  height: 900,
  aspectRatio: width / 900,
  orientation: OrientationType.Landscape,
  breakpoint: 'wide',
  hasTopNavigation: true,
  isExpanded: true,
  isCompact: false,
  fold: null,
});

const renderBand = (state: TrendingRecipesState): ReactTestInstance => {
  const { root } = renderComponent(
    <LayoutContext.Provider value={layoutAt(THREE_COLUMN_WIDTH)}>
      <StoresProvider value={makeStores(state)}>
        <WebHeroSection
          onOpenRecipe={jest.fn()}
          onOpenCreate={jest.fn()}
          onToggleSave={jest.fn()}
        />
      </StoresProvider>
    </LayoutContext.Provider>,
  );
  return root;
};

/** The flattened style of the single node carrying `testID`. */
const styleOf = (root: ReactTestInstance, testID: string): Record<string, unknown> =>
  flatStyle(
    root.find((node: ReactTestInstance) => node.props['testID'] === testID).props['style'],
  ) as unknown as Record<string, unknown>;

const instancesIn = (children: (ReactTestInstance | string)[]): ReactTestInstance[] =>
  children.filter((child): child is ReactTestInstance => !isString(child));

/**
 * The width share every block rendered on the line claims, in render order.
 *
 * `find` matches the composite `View`; the slots hang off the host node it
 * renders, one level down.
 */
const slotWidths = (root: ReactTestInstance): unknown[] => {
  const row = root.find((node: ReactTestInstance) => node.props['testID'] === WEB_HERO_ROW_TEST_ID);
  const host = instancesIn(row.children)[ValueConstants.zero];
  return instancesIn(host!.children).map((slot: ReactTestInstance) => {
    const style = flatStyle(slot.props['style']) as unknown as Record<string, unknown>;
    return { flexGrow: style['flexGrow'], flexBasis: style['flexBasis'], maxWidth: style['maxWidth'] };
  });
};

const LOADED: TrendingRecipesState = {
  status: StoreStatus.Loaded,
  recipes: [makeRecipe('a'), makeRecipe('b'), makeRecipe('c')],
};

describe('WebHeroSection — the band states no height of its own', () => {
  it('leaves no strip of dead space under the cards at the three-column width', () => {
    const row = styleOf(renderBand(LOADED), WEB_HERO_ROW_TEST_ID);

    expect(row['minHeight']).toBeUndefined();
    expect(row['height']).toBeUndefined();
  });

  it('sizes the loading placeholder by the same ratio', () => {
    const root = renderBand({ status: StoreStatus.Loading });

    expect(styleOf(root, WEB_HERO_ROW_TEST_ID)['minHeight']).toBeUndefined();
    expect(styleOf(root, WEB_HERO_SKELETON_FEATURED_TEST_ID)['aspectRatio']).toBe(
      aspectRatios.heroWide,
    );
  });

  // The ratio alone is not enough: it turns the featured block's WIDTH into the
  // band's height, so a placeholder that reserves a different set of slots is a
  // different width and therefore a different height. Dropping the AI slot from
  // the loading branch shrank the band ~140px on load.
  it('reserves the same slots while loading as it does once the recipes arrive', () => {
    expect(slotWidths(renderBand({ status: StoreStatus.Loading }))).toEqual(
      slotWidths(renderBand(LOADED)),
    );
  });
});

describe('WebHeroSection — by width and by state', () => {
  const bandAt = (width: number, state: TrendingRecipesState, load = jest.fn(async () => undefined)) => {
    const store = create<TrendingRecipesStore>(() => ({ state, load }));
    const { root } = renderComponent(
      <LayoutContext.Provider value={layoutAt(width)}>
        <StoresProvider value={{ trendingRecipesStore: store } as unknown as ApplicationStores}>
          <WebHeroSection onOpenRecipe={jest.fn()} onOpenCreate={jest.fn()} onToggleSave={jest.fn()} />
        </StoresProvider>
      </LayoutContext.Provider>,
    );
    return { root, load };
  };
  const shown = (root: ReactTestInstance): string[] => textContent(root);

  it('stacks to the featured recipe alone on a narrow window', () => {
    const { root } = bandAt(STACK_WIDTH_BELOW, LOADED);

    expect(shown(root)).toEqual(['featured-card']);
  });

  it('shows the featured recipe, the two runners-up and the AI panel on a wide window', () => {
    const { root } = bandAt(THREE_COLUMN_WIDTH, LOADED);

    expect(shown(root)).toEqual(['featured-card', 'mini-card', 'mini-card', 'ai-banner']);
  });

  it('drops the AI panel to its own wide band when the line has no room for it', () => {
    const { root } = bandAt(MID_WIDTH, LOADED);

    expect(shown(root)).toEqual(['featured-card', 'mini-card', 'mini-card', 'ai-banner']);
    expect(slotWidths(root)).not.toEqual(slotWidths(bandAt(THREE_COLUMN_WIDTH, LOADED).root));
  });

  it('holds the placeholder narrower on a narrow window, with only the featured slot', () => {
    const narrow = bandAt(STACK_WIDTH_BELOW, { status: StoreStatus.Loading }).root;
    const mid = bandAt(MID_WIDTH, { status: StoreStatus.Loading }).root;
    const wide = bandAt(THREE_COLUMN_WIDTH, { status: StoreStatus.Loading }).root;

    expect(slotWidths(narrow)).toHaveLength(1);
    expect(slotWidths(mid)).toHaveLength(2);
    expect(slotWidths(wide)).toHaveLength(3);
  });

  it('loads the trending recipes when it opens before any were asked for', () => {
    const { load } = bandAt(THREE_COLUMN_WIDTH, { status: StoreStatus.Idle });

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('reads the trending recipes again when the language changes', async () => {
    const { load } = bandAt(THREE_COLUMN_WIDTH, LOADED);
    expect(load).not.toHaveBeenCalled();

    await act(async () => setLocale('tr'));
    await act(async () => undefined);
    await act(async () => setLocale('en'));
    await act(async () => undefined);

    expect(load).toHaveBeenCalled();
  });

  it('does not ask again when the recipes are already there', () => {
    const { load } = bandAt(THREE_COLUMN_WIDTH, LOADED);

    expect(load).not.toHaveBeenCalled();
  });

  it.each([
    ['the trending list failed', { status: StoreStatus.Error, failure: new NetworkFailure() } as unknown as TrendingRecipesState],
    ['there are too few recipes to fill the band', { status: StoreStatus.Loaded, recipes: [makeRecipe('a')] } as TrendingRecipesState],
  ])('draws nothing when %s', (_name, state) => {
    expect(shown(bandAt(THREE_COLUMN_WIDTH, state).root)).toEqual([]);
  });
});

