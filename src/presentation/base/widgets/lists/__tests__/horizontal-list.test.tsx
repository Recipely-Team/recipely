/** In Arabic a sideways list never asked for its second page: the browser's offsets ran negative (2026-12-30). */
import { act } from 'react-test-renderer';
import { FlatList, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { HorizontalList } from '@presentation/base/widgets/lists/horizontal-list';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { setLocale } from '@presentation/i18n';

const VISIBLE = 300;
const CONTENT = 2000;
const rows = Array.from({ length: 5 }, (_, i) => `row ${i}`);

const mount = (onEndReached: () => void) =>
  renderComponent(
    <HorizontalList data={rows} keyExtractor={(row) => row} onEndReached={onEndReached} renderItem={({ item }) => <Text>{item}</Text>} />,
  ).renderer.root;

const directions = (node: ReturnType<typeof mount>): unknown[] =>
  node.findAllByType(View).map((view) => StyleSheet.flatten(view.props['style'] as StyleProp<ViewStyle>)?.direction).filter(Boolean);

describe('a sideways list', () => {
  afterEach(() => act(() => setLocale('en')));

  it.each(['en', 'ar'])('asks for the next page at the end of the row, not before (%s)', (locale) => {
    act(() => setLocale(locale));
    const onEndReached = jest.fn();
    const handlers = mount(onEndReached).findByType(ScrollView).props as Record<'onScroll' | 'onLayout', (event: object) => void> & {
      onContentSizeChange: (width: number, height: number) => void;
    };
    const scrollTo = (x: number): void => {
      act(() => {
        handlers.onScroll({
          timeStamp: x,
          nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: CONTENT, height: 50 }, layoutMeasurement: { width: VISIBLE, height: 50 } },
        });
      });
    };
    act(() => {
      handlers.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: VISIBLE, height: 50 } } });
      handlers.onContentSizeChange(CONTENT, 50);
    });

    scrollTo(10);
    expect(onEndReached).not.toHaveBeenCalled();
    scrollTo(CONTENT - VISIBLE);
    expect(onEndReached).toHaveBeenCalledTimes(1);
  });

  it('starts on the right in Arabic by flipping a left-to-right list, never by mirroring it', () => {
    act(() => setLocale('ar'));
    const root = mount(jest.fn());
    expect(root.findByType(FlatList).props['inverted']).toBe(true);
    // The list's own box counts from the left; each row inside reads from the right again.
    expect(directions(root)[0]).toBe('ltr');
    expect(directions(root)).toContain('rtl');
  });

  it('is an ordinary list in every other language', () => {
    const root = mount(jest.fn());
    expect(root.findByType(FlatList).props['inverted']).toBe(false);
    expect(directions(root)).not.toContain('rtl');
  });
});
