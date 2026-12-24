/** "Unblock", named for the person it frees, and unpressable while the request runs. */
import { ActivityIndicator } from 'react-native';
import { UnblockButton } from '@presentation/base/widgets/buttons/unblock-button';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const mount = (isPending: boolean) => {
  const onPress = jest.fn();
  return { onPress, ...renderComponent(<UnblockButton personName="Ayşe Yılmaz" isPending={isPending} onPress={onPress} />) };
};

const button = (root: ReturnType<typeof renderComponent>['root']) => root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function');

describe('UnblockButton', () => {
  it('names the person for a screen reader and unblocks on press', () => {
    const { root, onPress } = mount(false);

    pressByLabel(root, t().blocks.unblockName.replace('{name}', 'Ayşe Yılmaz'));

    expect(textContent(root)).toContain(t().blocks.unblock);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows progress instead of the label, busy and disabled, while pending', () => {
    const { root } = mount(true);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(textContent(root)).not.toContain(t().blocks.unblock);
    expect(button(root).props['disabled']).toBe(true);
    expect(button(root).props['accessibilityState']).toEqual({ busy: true, disabled: true });
  });

  it('dims while pressed, and more while pending', () => {
    const opacityOf = (isPending: boolean, pressed: boolean) => flatStyle(resolvePressStyles(mount(isPending).root, { pressed })[0]).opacity;

    expect(opacityOf(false, true)).toBe(opacities.pressedSubtle);
    expect(opacityOf(false, false)).toBe(opacities.full);
    expect(opacityOf(true, false)).toBe(opacities.disabled);
  });
});
