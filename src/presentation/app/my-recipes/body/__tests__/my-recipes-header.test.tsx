/** The phone My Recipes bar: its title and the create-new action. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@presentation/base/widgets/navigation/shopping-cart-button', () => ({ ShoppingCartButton: (): null => null }));
jest.mock('@presentation/base/widgets/navigation/notifications-bell-button', () => ({ NotificationsBellButton: (): null => null }));

import { MyRecipesHeader } from '@presentation/app/my-recipes/body/my-recipes-header';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('MyRecipesHeader', () => {
  it('shows the page title and opens recipe creation from the add button', () => {
    const onCreate = jest.fn();
    const { root } = renderComponent(<MyRecipesHeader onCreate={onCreate} />);

    expect(textContent(root)).toContain(t().myRecipes.title);
    pressByLabel(root, t().myRecipes.createNew);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});
