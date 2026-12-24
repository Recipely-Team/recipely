/** The static Recipes bar for an expanded native window; the web shell's top navigation replaces it. */
import { RecipesAppHeader } from '@presentation/app/recipes/body/recipes-app-header';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/widgets/navigation/shopping-cart-button', () => ({ ShoppingCartButton: (): null => null }));
jest.mock('@presentation/base/widgets/navigation/notifications-bell-button', () => ({ NotificationsBellButton: (): null => null }));

describe('RecipesAppHeader', () => {
  it('shows the Recipes title where the window has no top navigation', () => {
    const { root } = renderComponent(inLayout(<RecipesAppHeader />, { hasTopNavigation: false }));

    expect(textContent(root)).toContain(t().recipes.title);
  });

  it('draws nothing when the top navigation already carries the title', () => {
    const { root } = renderComponent(inLayout(<RecipesAppHeader />, { hasTopNavigation: true }));

    expect(textContent(root)).toEqual([]);
  });
});
