/** One ingredient row: quantity chip when the line has one, ticking it strikes it through, and the whole line stands in when nothing parses. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { IngredientCard } from '@presentation/app/recipes/[recipeId]/items/steps/ingredient-card';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { callProp } from '@presentation/base/test-support/node-props';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';

const mount = (raw: string, checked = false) => {
  const onToggle = jest.fn();
  return { onToggle, ...renderComponent(<IngredientCard raw={raw} checked={checked} onToggle={onToggle} />) };
};

const row = (root: ReturnType<typeof renderComponent>['root']) => root.find((n) => n.props['accessibilityRole'] === 'checkbox' && typeof n.props['onPress'] === 'function');

describe('IngredientCard', () => {
  it('shows the quantity apart from the name', () => {
    const { root } = mount('2 cups flour');

    expect(textContent(root)).toEqual(['2 cups', 'flour']);
  });

  it('shows the whole line when there is no quantity to split off', () => {
    const { root } = mount('Salt');

    expect(textContent(root)).toEqual(['Salt']);
  });

  it('keeps Turkish text intact', () => {
    const { root } = mount('1 su bardağı süt');

    expect(textContent(root).join(' ')).toContain('süt');
  });

  it('toggles when tapped', () => {
    const { root, onToggle } = mount('2 eggs');

    callProp(row(root), 'onPress');

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('reports its checked state, fades and strikes the name once ticked', () => {
    const open = mount('2 eggs', false);
    const done = mount('2 eggs', true);
    const nameStyle = (root: ReturnType<typeof renderComponent>['root']) => flatStyle(root.find((n) => n.props['variant'] === 'body').props['style']);

    expect(row(done.root).props['accessibilityState']).toEqual({ checked: true });
    expect(row(open.root).props['accessibilityState']).toEqual({ checked: false });
    expect(nameStyle(open.root).textDecorationLine).toBe('none');
    expect(nameStyle(done.root).textDecorationLine).toBe('line-through');
    expect(flatStyle(row(done.root).props['style']).opacity).toBe(opacities.disabledFaint);
    expect(flatStyle(row(open.root).props['style']).opacity).toBe(opacities.full);
  });
});
