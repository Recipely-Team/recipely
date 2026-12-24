import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { GameCard } from '@presentation/app/games/items/game-card';
import { opacities } from '@presentation/base/theme';

describe('GameCard', () => {
  const mount = (onPress = jest.fn()): ReturnType<typeof renderComponent> =>
    renderComponent(<GameCard name="Tiny Diner" kind="Arcade" blurb="Serve the queue" play="Play" cover="https://x.example/c.png" onPress={onPress} />);

  it('describes the whole card to a screen reader as one button and opens on tap', () => {
    const onPress = jest.fn();
    const { root } = mount(onPress);

    pressByLabel(root, 'Play: Tiny Diner. Serve the queue');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(textContent(root)).toEqual(expect.arrayContaining(['Arcade', 'Tiny Diner', 'Serve the queue', 'Play']));
  });

  it('dims the card while it is pressed', () => {
    const { root } = mount();

    const [pressed] = resolvePressStyles(root, { pressed: true });
    const [idle] = resolvePressStyles(root, {});

    expect(flatStyle(pressed).opacity).toBe(opacities.pressed);
    expect(flatStyle(idle).opacity).toBe(opacities.full);
  });
});
