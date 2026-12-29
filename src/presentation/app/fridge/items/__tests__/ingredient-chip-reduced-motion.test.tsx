/** With "reduce motion" on, a chip leaves without the layout animation but still removes. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<{ default: object }>('react-native-reanimated');
  return { ...actual, __esModule: true, default: actual.default, useReducedMotion: () => true };
});

import { IngredientChip } from '@presentation/app/fridge/items/ingredients/ingredient-chip';
import { ScanSweep } from '@presentation/app/fridge/items/capture/scan-sweep';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('IngredientChip with reduced motion', () => {
  it('still removes the ingredient', () => {
    const onRemove = jest.fn();
    const chip = { key: 'k', name: 'süt', sure: true };
    const { root } = renderComponent(<IngredientChip chip={chip} dense={false} onRemove={onRemove} />);

    pressByLabel(root, t().fridge.removeIngredient.replace('{name}', 'süt'));

    expect(onRemove).toHaveBeenCalledWith(chip);
  });

  it('shows the scan sweep without animating it', () => {
    const { renderer } = renderComponent(<ScanSweep height={100} />);

    expect(renderer.toJSON()).not.toBeNull();
  });
});
