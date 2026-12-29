/** The shopping button inside the web Ingredients card: primary-coloured, busy while adding, and its sign-in prompt follows the hook. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
const mockShopping = {
  canAdd: true,
  isAdding: false,
  add: jest.fn(),
  promptVisible: false,
  promptMessage: 'Sign in to keep a shopping list',
  closePrompt: jest.fn(),
  goToSignIn: jest.fn(),
};
jest.mock('@presentation/app/recipes/[recipeId]/hooks/shopping/use-add-to-shopping-list', () => ({ useAddToShoppingList: () => mockShopping }));

import { ActivityIndicator } from 'react-native';
import { AddToShoppingButton } from '@presentation/app/recipes/[recipeId]/items/shopping/add-to-shopping-button';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const source = { recipeId: 'r1', recipeName: 'Pancakes', lines: ['1 cup milk'] };
const mount = (inCard: boolean) => renderComponent(<AddToShoppingButton source={source} inCard={inCard} />);
const button = (root: ReturnType<typeof renderComponent>['root']) => root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function');
const fillOf = (root: ReturnType<typeof renderComponent>['root']) => flatStyle((button(root).props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: false })).backgroundColor;

describe('AddToShoppingButton', () => {
  beforeEach(() => Object.assign(mockShopping, { canAdd: true, isAdding: false, promptVisible: false }));

  it('draws nothing when there is nothing to buy', () => {
    mockShopping.canAdd = false;

    expect(textContent(mount(true).root)).toEqual([]);
  });

  it('adds from the button, in the card as well as outside it', () => {
    pressByText(mount(true).root, t().shopping.addIngredients);
    pressByText(mount(false).root, t().shopping.addIngredients);

    expect(mockShopping.add).toHaveBeenCalledTimes(2);
  });

  it('is primary inside the card and chip-coloured outside it', () => {
    expect(fillOf(mount(true).root)).not.toBe(fillOf(mount(false).root));
  });

  it('shows progress and cannot be pressed twice while adding', () => {
    mockShopping.isAdding = true;
    const { root } = mount(true);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(button(root).props['disabled']).toBe(true);
    expect(button(root).props['accessibilityState']).toEqual({ busy: true });
  });

  it('dims while pressed', () => {
    expect(resolvePressStyles(mount(true).root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressedSubtle);
  });

  it('shows the sign-in prompt when the hook asks for it', () => {
    mockShopping.promptVisible = true;
    const { root } = mount(false);

    expect(root.find((n) => n.props['message'] === mockShopping.promptMessage).props['visible']).toBe(true);
  });
});
