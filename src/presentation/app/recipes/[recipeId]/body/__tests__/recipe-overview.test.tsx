/** The recipe header: which facts show for a bare recipe and a well-known one, the like toggle, the author states and the owner's panel. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-diary-button', () => ({ AddToDiaryButton: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-plan-button', () => ({ AddToPlanButton: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/meta/recipe-meta-card', () => ({ RecipeMetaCard: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/publishing/owner-status-panel', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { OwnerStatusPanel: (): React.JSX.Element => <Text>owner-status</Text> };
});
jest.mock('@presentation/app/recipes/[recipeId]/items/meta/recipe-author-card', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { RecipeAuthorCard: (props: { authorName: string }): React.JSX.Element => <Text>{`author:${props.authorName}`}</Text> };
});

import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { StoreStatus } from '@application/store/store-status';
import { RecipeOverview, type RecipeOverviewProps } from '@presentation/app/recipes/[recipeId]/body/recipe-overview';
import { portionScalingFixture } from '@presentation/app/recipes/[recipeId]/model/portions/__fixtures__/portion-scaling-fixture';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (overrides: Partial<RecipeOverviewProps> = {}, recipeOverrides: Parameters<typeof recipeEntityOf>[0] = {}) => {
  const onToggleLike = jest.fn();
  const recipe = recipeEntityOf(recipeOverrides);
  const view = renderComponent(
    <RecipeOverview
      recipe={recipe}
      recipeId={recipe.id}
      liked={false}
      likeCount={0}
      commentTotal={0}
      authorState={{ status: StoreStatus.Unavailable }}
      onToggleLike={onToggleLike}
      isNutritionCalculating={false}
      photos={undefined}
      portions={portionScalingFixture()}
      {...overrides}
    />,
  );
  return { ...view, onToggleLike };
};

describe('RecipeOverview', () => {
  it('shows the name, and leaves out cuisine, rating, views and comments a recipe does not have', () => {
    const { root } = mount({}, { cuisine: '', rating: 0, viewCount: 0 });

    expect(textContent(root)).toContain('Menemen');
    expect(root.findAll((n) => n.props['name'] === 'globe-outline' || n.props['name'] === 'star' || n.props['name'] === 'eye-outline' || n.props['name'] === 'chatbubble-outline')).toHaveLength(0);
  });

  it('shows the rating, views and comment count when there are some', () => {
    const { root } = mount({ commentTotal: 3 }, { rating: 4.5, viewCount: 1200 });

    const texts = textContent(root).join('|');
    expect(texts).toContain('4.5');
    expect(texts).toContain('3');
    expect(root.findAll((n) => n.props['name'] === 'eye-outline').length).toBeGreaterThan(0);
  });

  it.each([
    [false, t().recipes.like],
    [true, t().recipes.unlike],
  ])('labels the heart for liked=%s and toggles the like', (liked, label) => {
    const { root, onToggleLike } = mount({ liked, likeCount: 7 });

    pressByLabel(root, label);

    expect(onToggleLike).toHaveBeenCalledTimes(1);
    expect(textContent(root)).toContain('7');
  });

  it('shows a placeholder while the author loads, the author once known, and nothing when unavailable', () => {
    expect(textContent(mount({ authorState: { status: StoreStatus.Loading } }).root).join('|')).not.toContain('author:');
    const resolved = mount({ authorState: { status: StoreStatus.Resolved, author: { authorName: 'Refika', recipeCount: 4, isOwner: false } } });
    expect(textContent(resolved.root)).toContain('author:Refika');
    expect(textContent(mount().root).join('|')).not.toContain('author:');
  });

  it('shows the owner’s status panel only when the owner has photo controls', () => {
    expect(textContent(mount().root)).not.toContain('owner-status');
    expect(textContent(mount({ photos: { onAdd: jest.fn() } as unknown as RecipeOverviewProps['photos'] }).root)).toContain('owner-status');
  });

  it('shows the tags a recipe has', () => {
    expect(textContent(mount({}, { tags: ['vegan', 'quick'] }).root)).toEqual(expect.arrayContaining(['vegan', 'quick']));
  });
});
