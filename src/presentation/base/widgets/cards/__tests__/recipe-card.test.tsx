/**
 * `RecipeCard`'s `tags` prop is optional (lean `RecipeSummaryEntity` list contexts
 * omit it entirely) — the tags-chip row must simply be absent rather than
 * crash or render empty chips when `tags` is undefined.
 */

import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { act } from 'react-test-renderer';
import { RecipeCard } from '@presentation/base/widgets/cards/recipe-card';
import { t } from '@presentation/i18n';

jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});
jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});

let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

const baseProps = {
  name: 'Tomato Soup',
  image: '',
  cuisine: 'Italian',
  difficulty: 'easy',
  rating: 4.5,
  onPress: jest.fn(),
};

describe('RecipeCard — tags', () => {
  it('renders without a tags prop (lean RecipeSummaryEntity list contexts)', () => {
    expect(() => renderComponent(<RecipeCard {...baseProps} />)).not.toThrow();
  });

  it('shows no tag chips when tags is omitted', () => {
    const { root } = renderComponent(<RecipeCard {...baseProps} />);

    expect(textContent(root)).not.toContain('vegan');
  });

  it('shows tag chips when tags is provided', () => {
    const { root } = renderComponent(<RecipeCard {...baseProps} tags={['vegan', 'quick']} />);

    const texts = textContent(root);
    expect(texts).toContain('vegan');
    expect(texts).toContain('quick');
  });
});

describe('RecipeCard — photos', () => {
  it('shows no count for a recipe with a single photo', () => {
    const { root } = renderComponent(<RecipeCard {...baseProps} photoCount={1} />);

    expect(textContent(root)).not.toContain('icon:image');
  });

  it('shows the count from two photos up', () => {
    const { root } = renderComponent(<RecipeCard {...baseProps} photoCount={3} />);

    const texts = textContent(root);
    expect(texts).toContain('icon:image');
    expect(texts).toContain('3');
  });

  it('offers the Created tab a way to the photos', () => {
    const onEditPhotos = jest.fn();
    const { root } = renderComponent(<RecipeCard {...baseProps} onEditPhotos={onEditPhotos} />);

    const button = root.findAll(
      (n) => n.props['accessibilityLabel'] === t().photoViewer.editPhotos && typeof n.props['onPress'] === 'function',
    )[0];
    (button?.props['onPress'] as () => void)();

    expect(onEditPhotos).toHaveBeenCalledTimes(1);
  });
});

describe('RecipeCard — likes', () => {
  const likeButton = (root: ReturnType<typeof renderComponent>['root'], label: string) =>
    root.findAll((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function')[0];

  it('offers no heart when nobody can like from here', () => {
    const { root } = renderComponent(<RecipeCard {...baseProps} />);

    expect(likeButton(root, t().recipes.like)).toBeUndefined();
    expect(likeButton(root, t().recipes.unlike)).toBeUndefined();
  });

  it('offers "like" for a recipe the viewer has not liked, with its count only when there is one', () => {
    const none = renderComponent(<RecipeCard {...baseProps} onLike={jest.fn()} likeCount={0} />);
    expect(likeButton(none.root, t().recipes.like)).toBeDefined();
    expect(textContent(none.root)).not.toContain('0');

    const some = renderComponent(<RecipeCard {...baseProps} onLike={jest.fn()} likeCount={7} />);
    expect(textContent(some.root)).toContain('7');
  });

  it('offers "unlike" once the viewer has liked it, and a tap reports the like', () => {
    const onLike = jest.fn();
    const { root } = renderComponent(<RecipeCard {...baseProps} onLike={onLike} likedByMe likeCount={2} />);

    expect(likeButton(root, t().recipes.like)).toBeUndefined();
    act(() => (likeButton(root, t().recipes.unlike)?.props['onPress'] as () => void)());
    expect(onLike).toHaveBeenCalledTimes(1);
  });
});

describe('RecipeCard — hover', () => {
  afterEach(() => {
    mockIsWeb = false;
  });

  const hoverHandlers = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => typeof n.props['onMouseEnter'] === 'function');

  it('lifts on hover only on the web and only when asked to', () => {
    mockIsWeb = false;
    expect(hoverHandlers(renderComponent(<RecipeCard {...baseProps} hoverEffect />).root)).toHaveLength(0);

    mockIsWeb = true;
    expect(hoverHandlers(renderComponent(<RecipeCard {...baseProps} />).root)).toHaveLength(0);
    const hovered = renderComponent(<RecipeCard {...baseProps} hoverEffect />).root;
    const target = hoverHandlers(hovered)[0];
    expect(target).toBeDefined();
    act(() => (target?.props['onMouseEnter'] as () => void)());
    act(() => (target?.props['onMouseLeave'] as () => void)());
  });
});
