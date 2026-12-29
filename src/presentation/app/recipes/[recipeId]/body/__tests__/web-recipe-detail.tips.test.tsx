/** The web recipe page's Tips section: "Tips · n" after Instructions, and no trace of it without tips. */
import { mockStoreReading } from '@presentation/base/test-support/mock-store-reading';
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */

jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-diary-button', () => ({ AddToDiaryButton: () => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-plan-button', () => ({ AddToPlanButton: () => null }));
jest.mock('@presentation/app/recipes/[recipeId]/body/cooked-photos/cooked-photos-section', () => ({ CookedPhotosSection: () => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/shopping/add-to-shopping-button', () => ({ AddToShoppingButton: () => null }));
jest.mock('expo-router', () => ({
  useRootNavigationState: () => ({ index: 0, routes: [{ name: 'recipes' }] }),
  usePathname: () => '/recipes/r1',
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  Link: ({ children }: { children?: unknown }) => children,
}));
jest.mock('@presentation/bootstrap/use-stores', () => ({
  useStores: () => ({
    taxonomyStore: mockStoreReading(() => ({ cuisines: [], categories: [] })),
    recipeDetailStore: mockStoreReading(() => ({ byId: {}, removePhoto: jest.fn(), isPhotoBusy: false })),
    recipeNoteStore: mockStoreReading(() => ({ edits: {} })),
    authStore: mockStoreReading(() => ({ state: { status: 'unauthenticated' } })),
    recipePublishingStore: mockStoreReading(() => ({ isBusy: false })),
  }),
}));

import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { WebRecipeDetail } from '@presentation/app/recipes/[recipeId]/body/web-recipe-detail';
import { portionScalingFixture } from '@presentation/app/recipes/[recipeId]/model/portions/__fixtures__/portion-scaling-fixture';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const render = (tips: string[]) =>
  renderComponent(
    <WebRecipeDetail
      {...({
        recipe: recipeEntityOf({ instructions: ['Chop the onion'], tips }),
        media: [],
        authorState: { status: 'loaded', author: { id: 'u1', displayName: 'Cook', recipeCount: 1 } },
        liked: false,
        likeCount: 0,
        isNutritionCalculating: false,
        userId: 'u1',
        isSaved: false,
        saveDisabled: false,
        onBack: jest.fn(),
        onToggleLike: jest.fn(),
        onToggleSave: jest.fn(),
        onCopyToDraft: jest.fn(),
        onDelete: jest.fn(),
        checkedIngredients: [],
        portions: portionScalingFixture(),
        onToggleIngredient: jest.fn(),
        completedSteps: [false],
        onToggleStep: jest.fn(),
        commentState: undefined,
        submitError: null,
        onAddComment: jest.fn(),
        onLoadMoreComments: jest.fn(),
        onToggleCommentLike: jest.fn(),
        onDeleteComment: jest.fn(),
        commentHighlight: { highlightedId: null, register: jest.fn(), onLayout: jest.fn() },
        isOwner: false,
      } as unknown as React.ComponentProps<typeof WebRecipeDetail>)}
    />,
  );

describe('the web recipe page Tips section', () => {
  it('shows "Tips · n" with the tips after the instructions', () => {
    const texts = textContent(render(['Salt early.', '  ', 'Rest it.']).root);

    expect(texts).toContain(`${t().recipes.tips} · 2`);
    expect(texts).toContain('Salt early.');
    expect(texts.indexOf('Salt early.')).toBeGreaterThan(texts.indexOf('Chop the onion'));
  });

  it('shows nothing for a recipe without tips', () => {
    const texts = textContent(render([]).root).join('|');

    expect(texts).not.toContain(t().recipes.tips);
  });
});
