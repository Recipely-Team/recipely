/** A photo still downloading showed a plain dark box under the recipe's name on the web feed (owner, 2026-12-30). */
import { act } from 'react-test-renderer';
import { Image } from 'expo-image';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { RECIPE_IMAGE_SHIMMER_TEST_ID, RecipeImage } from '@presentation/base/widgets/media/recipe-image';

const shimmers = (root: ReturnType<typeof renderComponent>['root']) =>
  root.findAll((n) => n.props['testID'] === RECIPE_IMAGE_SHIMMER_TEST_ID && typeof n.type === 'string');

describe('RecipeImage while the photo is on its way', () => {
  it('shimmers until the photo arrives, then shows the photo alone', () => {
    const { root } = renderComponent(<RecipeImage uri="https://x/a.jpg" accessibilityLabel="Soup" hasLoadingShimmer />);
    expect(shimmers(root)).toHaveLength(1);

    const onLoad = root.findByType(Image).props['onLoad'] as () => void;
    act(() => onLoad());

    expect(shimmers(root)).toHaveLength(0);
  });

  it('draws no shimmer where the caller did not ask', () => {
    const { root } = renderComponent(<RecipeImage uri="https://x/a.jpg" accessibilityLabel="Soup" />);

    expect(shimmers(root)).toHaveLength(0);
  });
});
