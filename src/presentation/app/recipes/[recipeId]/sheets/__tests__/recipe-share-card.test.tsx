import { Image, Platform, View } from 'react-native';
import { act } from 'react-test-renderer';
import { t } from '@presentation/i18n';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { RecipeShareCard } from '@presentation/app/recipes/[recipeId]/sheets/recipe-share-card';

const render = () =>
  renderComponent(
    <RecipeShareCard recipeName="Menemen" totalMinutes={20} servings={2} ingredients={['eggs']} onReady={jest.fn()} />,
  );
const cardView = (root: ReturnType<typeof render>['root']) => root.findAllByType(View)[0];

// Regression: `collapsable={false}` is native-only. On the web React wrote it
// to the DOM and warned "Received `false` for a non-boolean attribute
// `collapsable`", a red toast on every signed-in page of a dev build.
describe('RecipeShareCard', () => {
  it('does not hand the native-only collapsable prop to the web DOM', () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      expect(cardView(render().root)?.props['collapsable']).toBeUndefined();
    } finally {
      platform.restore();
    }
  });

  it('keeps the view un-flattened on native so it can be captured as an image', () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'ios');
    try {
      expect(cardView(render().root)?.props['collapsable']).toBe(false);
    } finally {
      platform.restore();
    }
  });
});

describe('RecipeShareCard — what it draws and when it is ready', () => {
  const mount = (props: Partial<React.ComponentProps<typeof RecipeShareCard>> = {}) => {
    const onReady = jest.fn();
    const view = renderComponent(<RecipeShareCard recipeName="Menemen" totalMinutes={20} servings={2} ingredients={['eggs', 'tomatoes']} onReady={onReady} {...props} />);
    return { ...view, onReady };
  };

  it('is ready at once when there is no photo to wait for', () => {
    const { onReady, root } = mount();

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(root.findAllByType(Image)).toHaveLength(0);
  });

  it('waits for the photo to load before it says it is ready', () => {
    const { onReady, root } = mount({ imageUrl: 'https://cdn.example.com/m.webp' });
    expect(onReady).not.toHaveBeenCalled();

    act(() => (root.findByType(Image).props['onLoad'] as () => void)());
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('falls back to the gradient and is ready when the photo fails', () => {
    const { onReady, root } = mount({ imageUrl: 'https://cdn.example.com/missing.webp' });

    act(() => (root.findByType(Image).props['onError'] as () => void)());

    expect(root.findAllByType(Image)).toHaveLength(0);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('names the recipe and its ingredients, and the cuisine when it has one', () => {
    const withCuisine = textContent(mount({ cuisine: 'Turkish' }).root).join('|');
    const without = textContent(mount().root).join('|');

    expect(withCuisine).toContain('Menemen');
    expect(withCuisine).toContain('eggs');
    expect(withCuisine.toLowerCase()).toContain('turkish');
    expect(without.toLowerCase()).not.toContain('turkish');
  });

  it('says how many more ingredients there are when they do not all fit', () => {
    const many = Array.from({ length: 30 }, (_, n) => `ingredient ${String(n)}`);
    const texts = textContent(mount({ ingredients: many }).root);

    expect(texts.some((text) => /^\s*\+\d+ more$/.test(text))).toBe(true);
  });

  it('leaves out the ingredient block and the meta line when there is nothing to put in them', () => {
    const texts = textContent(mount({ ingredients: [], totalMinutes: 0, servings: 0 }).root).join('|');

    expect(texts.toLowerCase()).not.toContain(t().recipes.shareCardNeed.toLowerCase());
  });
});
