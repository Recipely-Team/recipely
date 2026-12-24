/** The floating back control over the hero photo: named for where it goes, below the status bar, and it goes back. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
const mockGoBack = jest.fn();
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBack }));

import { DetailBackButton } from '@presentation/app/recipes/[recipeId]/items/detail-back-button';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';

describe('DetailBackButton', () => {
  beforeEach(() => mockGoBack.mockClear());

  it('goes back from a control named for its destination', () => {
    const { root } = renderComponent(<DetailBackButton label="Back to Recipes" top={40} />);

    pressByLabel(root, 'Back to Recipes');

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('sits below the status bar', () => {
    const { root } = renderComponent(<DetailBackButton label="Back" top={52} />);
    const button = root.find((n) => n.props['accessibilityLabel'] === 'Back' && typeof n.props['onPress'] === 'function');

    expect(flatStyle(button.props['style']).top).toBe(52);
  });
});
