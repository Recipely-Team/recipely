/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
/**
 * The detail screen is composition: it must hand each child exactly what the
 * view-model says, hide phone-only chrome on a wide window and offer the
 * owner's photo controls to the owner alone. The hooks and heavy children are
 * stubbed; this suite is about the wiring between them.
 */
import type { UseRecipeDetailResult } from '@presentation/app/recipes/[recipeId]/model/use-recipe-detail-result';

const mockRouter = { dismissTo: jest.fn(), push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true };
const mockState: {
  vm: Partial<UseRecipeDetailResult>;
  content: Record<string, unknown> | null;
  floating: Record<string, unknown> | null;
  share: Record<string, unknown> | null;
  sheets: Record<string, unknown> | null;
  stateView: Record<string, unknown> | null;
  title: Record<string, unknown> | null;
  backButton: Record<string, unknown> | null;
  photos: { remove: jest.Mock; pickAndAdd: jest.Mock; isBusy: boolean; error: string | null; onDismissError: jest.Mock };
  removal: { request: jest.Mock; pending: unknown; confirm: jest.Mock; cancel: jest.Mock };
} = {
  vm: {},
  content: null,
  floating: null,
  share: null,
  sheets: null,
  stateView: null,
  title: null,
  backButton: null,
  photos: { remove: jest.fn(), pickAndAdd: jest.fn(), isBusy: false, error: null, onDismissError: jest.fn() },
  removal: { request: jest.fn(), pending: null, confirm: jest.fn(), cancel: jest.fn() },
};

jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({}), usePathname: () => '/recipes/r1' }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-recipe-detail', () => ({ useRecipeDetail: () => mockState.vm }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-recipe-detail-assistant', () => ({
  useRecipeDetailAssistant: () => ({ onScroll: jest.fn(), unsavePending: false, confirmUnsave: jest.fn(), cancelUnsave: jest.fn() }),
}));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-comment-highlight', () => ({ useCommentHighlight: () => ({ scrollViewProps: {} }) }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-back-label', () => ({ useBackLabel: () => 'Back to feed' }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/photos/use-recipe-photo-upload', () => ({ useRecipePhotoUpload: () => mockState.photos }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/photos/use-photo-removal', () => ({ usePhotoRemoval: () => mockState.removal }));
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => jest.fn() }));
jest.mock('@presentation/base/errors/use-report-failure', () => ({ useReportFailure: jest.fn() }));
jest.mock('@presentation/base/widgets/head/page-title', () => ({
  PageTitle: (props: Record<string, unknown>): null => {
    mockState.title = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/items/detail-back-button', () => ({
  DetailBackButton: (props: Record<string, unknown>): null => {
    mockState.backButton = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/items/state-view', () => ({
  StateView: (props: Record<string, unknown> & { children: React.ReactNode }): React.ReactNode => {
    mockState.stateView = props;
    return props.children;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/body/recipe-detail-content', () => ({
  RecipeDetailContent: (props: Record<string, unknown>): null => {
    mockState.content = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/body/recipe-floating-actions', () => ({
  RecipeFloatingActions: (props: Record<string, unknown>): null => {
    mockState.floating = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/sheets/recipe-share-sheet', () => ({
  RecipeShareSheet: (props: Record<string, unknown>): null => {
    mockState.share = props;
    return null;
  },
}));
jest.mock('@presentation/app/recipes/[recipeId]/sheets/recipe-detail-sheets', () => ({
  RecipeDetailSheets: (props: Record<string, unknown>): null => {
    mockState.sheets = props;
    return null;
  },
}));

import { renderComponent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { RecipeDetailScreen } from '@presentation/app/recipes/[recipeId]';
import { RoutePaths } from '@presentation/base/constants';
import { StateViewStatus } from '@presentation/app/recipes/[recipeId]/model/state-view-status';
import { t } from '@presentation/i18n';

const recipe = (instructions: string[]) =>
  ({ name: 'Mercimek çorbası', instructions, prepTimeMinutes: 10, cookTimeMinutes: 25, servings: 4, ingredients: [] }) as unknown as UseRecipeDetailResult['recipe'];

const setVm = (over: Partial<UseRecipeDetailResult>): void => {
  mockState.vm = {
    recipeId: 'r1',
    status: StateViewStatus.Content,
    failure: undefined,
    onRetry: jest.fn(),
    recipe: recipe(['Boil']),
    liked: true,
    isSaved: false,
    saveDisabled: false,
    isOwner: false,
    canShare: true,
    shareOpen: false,
    cuisineName: 'Turkish',
    firstImageUrl: 'https://cdn.example.com/a.jpg',
    onOpenShare: jest.fn(),
    ...over,
  };
};

describe('RecipeDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.content = mockState.floating = mockState.share = mockState.sheets = mockState.stateView = mockState.title = mockState.backButton = null;
    mockState.photos.isBusy = false;
    setVm({});
  });

  it('titles the page with the recipe name', () => {
    renderComponent(<RecipeDetailScreen />);

    expect(mockState.title?.['subject']).toBe('Mercimek çorbası');
  });

  it('titles the page with nothing while the recipe has not loaded', () => {
    setVm({ recipe: null, status: StateViewStatus.Loading });

    renderComponent(<RecipeDetailScreen />);

    expect(mockState.title?.['subject']).toBeUndefined();
    expect(mockState.floating).toBeNull();
    expect(mockState.share).toBeNull();
    expect(mockState.stateView?.['status']).toBe(StateViewStatus.Loading);
  });

  it('gives a visitor no photo controls', () => {
    renderComponent(<RecipeDetailScreen />);

    expect(mockState.content?.['ownerPhotoControls']).toBeUndefined();
  });

  it('gives the owner photo controls that add, ask before removing, and show the busy state', () => {
    mockState.photos.isBusy = true;
    setVm({ isOwner: true });

    renderComponent(<RecipeDetailScreen />);

    const controls = mockState.content?.['ownerPhotoControls'] as { onAdd: () => void; onRemove: unknown; isBusy: boolean };
    controls.onAdd();
    expect(mockState.photos.pickAndAdd).toHaveBeenCalledTimes(1);
    expect(controls.onRemove).toBe(mockState.removal.request);
    expect(controls.isBusy).toBe(true);
  });

  it('sends "browse recipes" from the error state to the feed', () => {
    setVm({ status: StateViewStatus.Error });

    renderComponent(<RecipeDetailScreen />);
    (mockState.stateView?.['onSecondary'] as () => void)();

    expect(mockState.stateView?.['secondaryLabel']).toBe(t().recipes.browseRecipes);
    expect(mockRouter.dismissTo).toHaveBeenCalledWith(RoutePaths.recipes);
  });

  it('shows the floating actions and the back button on a phone, with cooking only when there are steps', () => {
    setVm({ recipe: recipe([]) });

    renderComponent(<RecipeDetailScreen />);

    expect(mockState.backButton?.['label']).toBe('Back to feed');
    expect(mockState.floating).toMatchObject({ recipeId: 'r1', canCook: false, liked: true, isSaved: false });
  });

  it('lets the phone cook a recipe that has steps', () => {
    renderComponent(<RecipeDetailScreen />);

    expect(mockState.floating?.['canCook']).toBe(true);
  });

  it('hides the share action when the recipe cannot be shared yet', () => {
    setVm({ canShare: false });

    renderComponent(<RecipeDetailScreen />);

    expect(mockState.floating?.['onShare']).toBeNull();
  });

  it('offers the share action when the recipe is published', () => {
    const onOpenShare = jest.fn();
    setVm({ canShare: true, onOpenShare });

    renderComponent(<RecipeDetailScreen />);

    expect(mockState.floating?.['onShare']).toBe(onOpenShare);
  });

  it('drops the floating actions and the back button on a wide window but keeps the share sheet', () => {
    renderComponent(inLayout(<RecipeDetailScreen />));

    expect(mockState.backButton).toBeNull();
    expect(mockState.floating).toBeNull();
    expect(mockState.content?.['isExpanded']).toBe(true);
    expect(mockState.share).toMatchObject({ recipeName: 'Mercimek çorbası', cuisine: 'Turkish', totalMinutes: 35, servings: 4 });
    expect(String(mockState.share?.['url'])).toContain('r1');
  });
});
