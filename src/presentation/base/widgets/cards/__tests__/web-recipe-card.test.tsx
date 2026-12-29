/** The web recipe card: open, save, the owner's badge, hover lift on the web only, and likes read from the recipe unless overridden. */
import { act } from 'react-test-renderer';
import { create } from 'zustand';
import type { ApplicationStores } from '@application/di/application-stores';
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { WebRecipeCard } from '@presentation/base/widgets/cards/web-recipe-card';
import { t } from '@presentation/i18n';

let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

const recipeSummaryOf = (overrides: Partial<Parameters<typeof RecipeSummaryEntity.create>[0]> = {}): RecipeSummaryEntity => {
  const created = RecipeSummaryEntity.create({
    id: 'r1', name: 'Menemen', image: '', cuisine: '', category: '', difficulty: Difficulty.Easy, totalTimeMinutes: 20, rating: 4,
    isPublished: true, moderationStatus: 'approved', likeCount: 0, likedByMe: false, commentCount: 0, viewCount: 0,
    origin: RecipeOrigin.User, sourcePlatform: null, aiWritten: false, photoCount: 0, caloriesPerServing: 0, ...overrides,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

const stores = { taxonomyStore: create(() => ({ cuisines: [], categories: [], status: 'idle', failure: null })) } as unknown as Partial<ApplicationStores>;

const mount = (props: Partial<React.ComponentProps<typeof WebRecipeCard>> = {}) => {
  const fns = { onOpen: jest.fn(), onToggleSave: jest.fn() };
  const view = renderComponent(<WebRecipeCard recipe={recipeSummaryOf({ id: 'r1', name: 'Menemen' })} saved={false} {...fns} {...props} />, stores);
  return { ...view, fns };
};

const byLabel = (root: ReturnType<typeof mount>['root'], label: string) => root.findAll((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function')[0];

afterEach(() => {
  mockIsWeb = false;
});

describe('WebRecipeCard', () => {
  it('shows the recipe and opens it by id', () => {
    const { root, fns } = mount();

    expect(textContent(root)).toContain('Menemen');
    const open = root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function' && n.props['accessibilityLabel'] !== t().recipes.save)[0];
    act(() => (open?.props['onPress'] as () => void)());
    expect(fns.onOpen).toHaveBeenCalledWith('r1');
  });

  it.each([
    [false, t().recipes.save],
    [true, t().recipes.saved],
  ])('labels the bookmark for saved=%s and toggles by id', (saved, label) => {
    const { root, fns } = mount({ saved });

    act(() => (byLabel(root, label)?.props['onPress'] as () => void)());

    expect(fns.onToggleSave).toHaveBeenCalledWith('r1');
  });

  it('shows the status badge only on the owner’s own cards', () => {
    const own = textContent(mount({ ownedByMe: true, recipe: recipeSummaryOf({ moderationStatus: 'pending' }) }).root);
    const other = textContent(mount({ recipe: recipeSummaryOf({ moderationStatus: 'pending' }) }).root);

    expect(own.length).toBeGreaterThan(other.length);
  });

  it('shows the recipe’s own like count and heart unless the caller overrides them', () => {
    const own = mount({ recipe: recipeSummaryOf({ likeCount: 4, likedByMe: false }) });
    expect(textContent(own.root)).toContain('4');

    const overridden = mount({ recipe: recipeSummaryOf({ likeCount: 4, likedByMe: false }), likeCount: 9, likedByMe: true });
    expect(textContent(overridden.root)).toContain('9');
    expect(textContent(overridden.root)).not.toContain('4');
  });

  it('lifts on hover only on the web', () => {
    const hoverTargets = (root: ReturnType<typeof mount>['root']) => root.findAll((n) => typeof n.props['onMouseEnter'] === 'function');

    mockIsWeb = false;
    expect(hoverTargets(mount().root)).toHaveLength(0);

    mockIsWeb = true;
    const target = hoverTargets(mount().root)[0];
    expect(target).toBeDefined();
    act(() => (target?.props['onMouseEnter'] as () => void)());
    act(() => (target?.props['onMouseLeave'] as () => void)());
  });
});
