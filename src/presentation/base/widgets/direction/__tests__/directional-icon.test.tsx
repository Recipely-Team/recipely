/** Arabic reads from the right: "back" has to point right, and a cart or an "up" arrow must not flip. */
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { DirectionalIcon, type DirectionalIconProps } from '@presentation/base/widgets/direction/directional-icon';
import { LayoutDirection } from '@presentation/base/widgets/direction/layout-direction';
import { ReadableText } from '@presentation/base/widgets/text/readable-text';
import { setLocale } from '@presentation/i18n';

const transformOf = (name: DirectionalIconProps['name']): unknown => {
  const icon = renderComponent(<DirectionalIcon name={name} size={20} />).root.findByType(Ionicons);
  return StyleSheet.flatten(icon.props['style'] as TextStyle | undefined)?.transform;
};

describe('reading direction', () => {
  afterEach(() => setLocale('en'));

  it('mirrors back and forward arrows in Arabic, and nothing else', () => {
    setLocale('ar');

    expect(transformOf('chevron-back')).toEqual([{ scaleX: -1 }]);
    expect(transformOf('arrow-forward')).toEqual([{ scaleX: -1 }]);
    expect(transformOf('arrow-up')).toBeUndefined();
    expect(transformOf('cart-outline')).toBeUndefined();
  });

  it('leaves arrows alone in a left-to-right language', () => {
    setLocale('ja');

    expect(transformOf('chevron-back')).toBeUndefined();
  });

  it('lays its children out from the side it is told', () => {
    const directionOf = (isRightToLeft: boolean): unknown => {
      const tree = renderComponent(<LayoutDirection isRightToLeft={isRightToLeft}>{null}</LayoutDirection>).root;
      const boxes = tree.findAllByType(View).map((n) => StyleSheet.flatten(n.props['style'] as ViewStyle | undefined));
      return boxes.find((style) => style?.direction !== undefined)?.direction;
    };

    expect([directionOf(true), directionOf(false)]).toEqual(['rtl', 'ltr']);
  });

  it('reads a line with Arabic in it from the right, whatever comes first', () => {
    const directionOf = (text: string): unknown =>
      StyleSheet.flatten(renderComponent(<ReadableText>{text}</ReadableText>).root.findByType(Text).props['style'] as TextStyle | undefined)?.writingDirection;
    setLocale('ar');

    expect([directionOf('500 g صدر دجاج'), directionOf('@cook')]).toEqual(['rtl', undefined]);
  });

  it('never spaces out letters that join', () => {
    const spacingOf = (): unknown => {
      const text = renderComponent(<ReadableText style={{ letterSpacing: 2 }}>x</ReadableText>).root;
      return StyleSheet.flatten(text.findByType(Text).props['style'] as TextStyle)?.letterSpacing;
    };
    setLocale('ar');
    expect(spacingOf()).toBe(0);
    setLocale('ko');
    expect(spacingOf()).toBe(2);
  });
});
