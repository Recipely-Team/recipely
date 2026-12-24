/** The plain screen frame: padded or flush, fixed or scrolling, and pull-to-refresh only when a refresh is wired. */
import { RefreshControl, ScrollView, Text } from 'react-native';
import { ScreenContainer } from '@presentation/base/widgets/layout/screen-container';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';

describe('ScreenContainer', () => {
  it('shows its children in a fixed frame that does not scroll', () => {
    const { root } = renderComponent(<ScreenContainer><Text>hello</Text></ScreenContainer>);

    expect(textContent(root)).toContain('hello');
    expect(root.findAllByType(ScrollView)).toHaveLength(0);
  });

  it('pads its content unless told not to', () => {
    const padded = renderComponent(<ScreenContainer><Text>x</Text></ScreenContainer>).root;
    const flush = renderComponent(<ScreenContainer padded={false}><Text>x</Text></ScreenContainer>).root;
    const paddingOf = (root: typeof padded): unknown => flatStyle(root.findAll((n) => n.props['style'] !== undefined && 'padding' in flatStyle(n.props['style']))[0]?.props['style'])['padding'];

    expect(paddingOf(padded)).toBeDefined();
    expect(paddingOf(flush)).toBeUndefined();
  });

  it('scrolls when asked, with a refresh control only when there is something to refresh', () => {
    const plain = renderComponent(<ScreenContainer scrollable><Text>x</Text></ScreenContainer>).root;
    const refreshable = renderComponent(<ScreenContainer scrollable onRefresh={jest.fn()} refreshing><Text>x</Text></ScreenContainer>).root;

    expect(plain.findAllByType(ScrollView).length).toBeGreaterThan(0);
    expect(plain.findAllByType(RefreshControl)).toHaveLength(0);
    expect(refreshable.findByType(RefreshControl).props['refreshing']).toBe(true);
  });

  it('shows a pull-to-refresh as idle unless it says refreshing', () => {
    const { root } = renderComponent(<ScreenContainer scrollable onRefresh={jest.fn()}><Text>x</Text></ScreenContainer>);

    expect(root.findByType(RefreshControl).props['refreshing']).toBe(false);
  });

  it('hands the refresh back to the caller', () => {
    const onRefresh = jest.fn();
    const { root } = renderComponent(<ScreenContainer scrollable onRefresh={onRefresh}><Text>x</Text></ScreenContainer>);

    (root.findByType(RefreshControl).props['onRefresh'] as () => void)();

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
