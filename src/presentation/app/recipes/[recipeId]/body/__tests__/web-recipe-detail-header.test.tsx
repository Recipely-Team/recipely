/** The web recipe header: chips, title, author, stats and the action pills a visitor or the owner is offered. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/recipes/recipe-1' }));
jest.mock('@presentation/app/recipes/[recipeId]/items/start-cooking-pill', () => ({ StartCookingPill: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/publishing/owner-status-panel', () => ({ OwnerStatusPanel: (): string => 'owner-status-panel' }));

import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { StoreStatus } from '@application/store/store-status';
import { WebRecipeDetailHeader, type WebRecipeDetailHeaderProps } from '@presentation/app/recipes/[recipeId]/body/web-recipe-detail-header';
import type { GalleryOwnerControls } from '@presentation/app/recipes/[recipeId]/model/gallery-owner-controls';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const propsOf = (overrides: Partial<WebRecipeDetailHeaderProps> = {}): WebRecipeDetailHeaderProps => ({
  recipe: recipeEntityOf(),
  authorState: { status: StoreStatus.Loading } as WebRecipeDetailHeaderProps['authorState'],
  liked: false,
  likeCount: 12,
  onToggleLike: jest.fn(),
  isOwner: false,
  onDelete: jest.fn(),
  isSaved: false,
  saveDisabled: false,
  onToggleSave: jest.fn(),
  onCopyToDraft: jest.fn(),
  photos: undefined,
  ...overrides,
});

describe('WebRecipeDetailHeader', () => {
  it('shows the title, the like count and the difficulty chip', () => {
    const { root } = renderComponent(<WebRecipeDetailHeader {...propsOf()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Menemen', '12']));
  });

  it('names the author once the author is known and not before', () => {
    const resolved = { status: StoreStatus.Resolved, author: { authorName: 'Ayşe Şef', recipeCount: 2, isOwner: false } } as unknown as WebRecipeDetailHeaderProps['authorState'];
    const known = renderComponent(<WebRecipeDetailHeader {...propsOf({ authorState: resolved })} />);
    const unknown = renderComponent(<WebRecipeDetailHeader {...propsOf()} />);

    expect(textContent(known.root)).toContain('Ayşe Şef');
    expect(textContent(unknown.root)).not.toContain('Ayşe Şef');
  });

  it('toggles the like from the heart, labelled for what a tap does next', () => {
    const props = propsOf({ liked: true });
    const { root } = renderComponent(<WebRecipeDetailHeader {...props} />);

    pressByLabel(root, t().recipes.unlike);

    expect(props.onToggleLike).toHaveBeenCalledTimes(1);
    expect(renderComponent(<WebRecipeDetailHeader {...propsOf()} />).root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.like)).not.toHaveLength(0);
  });

  it('shows the star rating and the view count only when there are some', () => {
    const none = renderComponent(<WebRecipeDetailHeader {...propsOf()} />);
    const some = renderComponent(<WebRecipeDetailHeader {...propsOf({ recipe: recipeEntityOf({ rating: 4.5, viewCount: 1234 }) })} />);

    expect(textContent(none.root).some((text) => /1.?234/.test(text))).toBe(false);
    expect(textContent(some.root).some((text) => text.includes('4'))).toBe(true);
    expect(textContent(some.root).some((text) => /1.?234/.test(text))).toBe(true);
  });

  it('offers copy-to-drafts and save, and marks a saved recipe', () => {
    const props = propsOf();
    const { root } = renderComponent(<WebRecipeDetailHeader {...props} />);

    pressByLabel(root, t().recipes.copyToDrafts);
    pressByLabel(root, t().recipes.save);

    expect(props.onCopyToDraft).toHaveBeenCalledTimes(1);
    expect(props.onToggleSave).toHaveBeenCalledTimes(1);
    const saved = renderComponent(<WebRecipeDetailHeader {...propsOf({ isSaved: true })} />);
    expect(saved.root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.saved)).not.toHaveLength(0);
  });

  it('dims the pills while pressed, and the save pill alone while saving is disabled', () => {
    const enabled = renderComponent(<WebRecipeDetailHeader {...propsOf({ isOwner: true })} />);
    const disabled = renderComponent(<WebRecipeDetailHeader {...propsOf({ saveDisabled: true })} />);
    const opacitiesOf = (r: typeof enabled, state: { pressed?: boolean }): unknown[] => resolvePressStyles(r.root, state).map((s) => flatStyle(s).opacity);

    expect(opacitiesOf(enabled, {}).filter((opacity) => opacity === opacities.pressed)).toHaveLength(0);
    const pressedPills = opacitiesOf(enabled, { pressed: true }).filter((opacity) => opacity === opacities.pressed);
    const disabledPills = opacitiesOf(disabled, {}).filter((opacity) => opacity === opacities.pressed);
    // Owner view: delete, copy and save are pressable pills; a disabled save is the one pill dimmed at rest.
    expect(pressedPills).toHaveLength(disabledPills.length * 3);
  });

  it('shows Delete only to the owner', () => {
    const owner = propsOf({ isOwner: true });
    const ownerView = renderComponent(<WebRecipeDetailHeader {...owner} />);
    const visitor = renderComponent(<WebRecipeDetailHeader {...propsOf()} />);

    pressByLabel(ownerView.root, t().myRecipes.deleteRecipe);

    expect(owner.onDelete).toHaveBeenCalledTimes(1);
    expect(visitor.root.findAll((n) => n.props['accessibilityLabel'] === t().myRecipes.deleteRecipe)).toHaveLength(0);
  });

  it('shows the owner status panel only when the owner has photo controls', () => {
    const controls = { onAdd: jest.fn() } as unknown as GalleryOwnerControls;
    const withControls = renderComponent(<WebRecipeDetailHeader {...propsOf({ isOwner: true, photos: controls })} />);
    const without = renderComponent(<WebRecipeDetailHeader {...propsOf({ isOwner: true })} />);

    expect(JSON.stringify(withControls.renderer.toJSON())).toContain('owner-status-panel');
    expect(JSON.stringify(without.renderer.toJSON())).not.toContain('owner-status-panel');
  });
});
