/** The AI tips card: blank lines dropped, at most five rows, nothing at all without a tip, a list for screen readers. */
import { View } from 'react-native';
import { RecipeTipsCard } from '@presentation/base/widgets/tips/recipe-tips-card';
import { visibleRecipeTips } from '@presentation/base/widgets/tips/visible-recipe-tips';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';

jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Icon = (props: { name: string }): React.JSX.Element => <Text>{`icon:${props.name}`}</Text>;
  return Icon;
});

/** Views only: `findAll` also returns the composite wrapping each one. */
const hostsWhere = (tips: readonly string[], match: (props: Record<string, unknown>) => boolean) =>
  renderComponent(<RecipeTipsCard tips={tips} />).root.findAllByType(View).filter((n) => match(n.props));

const rowsOf = (tips: readonly string[]) => hostsWhere(tips, (p) => p['role'] === 'listitem');

describe('visibleRecipeTips', () => {
  it('drops blank lines before capping', () => {
    expect(visibleRecipeTips(['a', '  ', '', 'b'])).toEqual(['a', 'b']);
  });

  it('keeps the first five', () => {
    expect(visibleRecipeTips(['1', '2', '3', '4', '5', '6', '7'])).toEqual(['1', '2', '3', '4', '5']);
  });
});

describe('RecipeTipsCard', () => {
  it.each([[[]], [['  ', '']]])('renders nothing for %j', (tips) => {
    expect(hostsWhere(tips, (p) => p['accessibilityRole'] === 'list')).toHaveLength(0);
  });

  it('shows one row per tip, skipping blanks', () => {
    expect(rowsOf(['Salt early.', ' ', 'Rest it.'])).toHaveLength(2);
  });

  it('caps the card at five rows', () => {
    expect(rowsOf(['1', '2', '3', '4', '5', '6'])).toHaveLength(5);
  });

  it('is a list of list items', () => {
    const { root } = renderComponent(<RecipeTipsCard tips={['One', 'Two']} />);

    expect(hostsWhere(['One', 'Two'], (p) => p['accessibilityRole'] === 'list')).toHaveLength(1);
    expect(textContent(root)).toEqual(expect.arrayContaining(['One', 'Two']));
  });

  // Android has no `listitem` accessibilityRole: it threw while drawing the card and took the whole app screen down.
  it('does not blank the Android app after an AI recipe with tips', () => {
    expect(hostsWhere(['One', 'Two'], (p) => p['accessibilityRole'] === 'listitem')).toHaveLength(0);
  });

  it('hides each bulb from screen readers', () => {
    const hidden = hostsWhere(
      ['One', 'Two'],
      (p) => p['importantForAccessibility'] === 'no-hide-descendants' && p['accessibilityElementsHidden'] === true,
    );
    expect(hidden).toHaveLength(2);
  });
});
