/** The floating cluster over the hero: like and save read their state to a screen reader, and a disabled save cannot be pressed. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { RecipeFloatingActions } from '@presentation/app/recipes/[recipeId]/body/recipe-floating-actions';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const mount = (over: { liked?: boolean; isSaved?: boolean; saveDisabled?: boolean } = {}) => {
  const fns = { onShare: jest.fn(), onCopyToDraft: jest.fn(), onToggleLike: jest.fn(), onToggleSave: jest.fn() };
  const view = renderComponent(<RecipeFloatingActions insetsTop={0} recipeId="r1" canCook={false} liked={over.liked ?? false} isSaved={over.isSaved ?? false} saveDisabled={over.saveDisabled ?? false} {...fns} />);
  return { fns, ...view };
};

const buttonOf = (root: ReturnType<typeof renderComponent>['root'], label: string) => root.find((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function');

describe('RecipeFloatingActions states', () => {
  it('offers Like to a recipe that is not liked and Unlike to one that is', () => {
    const open = mount({ liked: false });
    const liked = mount({ liked: true });

    expect(buttonOf(open.root, t().recipes.like).props['accessibilityState']).toEqual({ selected: false });
    expect(buttonOf(liked.root, t().recipes.unlike).props['accessibilityState']).toEqual({ selected: true });
    pressByLabel(liked.root, t().recipes.unlike);
    expect(liked.fns.onToggleLike).toHaveBeenCalledTimes(1);
  });

  it('reads Saved for a saved recipe and toggles it', () => {
    const { root, fns } = mount({ isSaved: true });

    pressByLabel(root, t().recipes.saved);

    expect(buttonOf(root, t().recipes.saved).props['accessibilityState']).toEqual({ selected: true, disabled: false });
    expect(fns.onToggleSave).toHaveBeenCalledTimes(1);
  });

  it('dims the save button and disables it while saving is not possible', () => {
    const { root } = mount({ saveDisabled: true });
    const save = buttonOf(root, t().recipes.save);

    expect(save.props['disabled']).toBe(true);
    expect(save.props['accessibilityState']).toEqual({ selected: false, disabled: true });
    expect(flatStyle(save.props['style']).opacity).toBe(opacities.disabled);
  });
});
