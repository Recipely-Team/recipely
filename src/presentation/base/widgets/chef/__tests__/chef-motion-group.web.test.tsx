import { G } from 'react-native-svg';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { ChefMotionGroup } from '@presentation/base/widgets/chef/render/chef-motion-group.web';
import { track } from '@presentation/base/widgets/chef/motion/track-builders-animation';

/**
 * Reported as: dev web crashed to "Something went wrong" with
 * "Failed to set an indexed property [0] on 'CSSStyleDeclaration'". Reanimated
 * hands an SVG group's animated props to the DOM style on the web; the web chef
 * must draw a plain `transform` attribute instead.
 */
describe('ChefMotionGroup on the web', () => {
  it('draws a plain SVG transform, not animated props', () => {
    const { root } = renderComponent(
      <ChefMotionGroup clock={{ get: () => 0 } as never} track={track(1000, [[[0, 1], { rotate: 10 }]])} rest={{ rotate: 0 }} origin={[10, 20]}>
        {null}
      </ChefMotionGroup>,
    );
    const group = root.findByType(G);
    expect(group.props['transform']).toMatch(/^matrix\(/);
    expect(group.props['animatedProps']).toBeUndefined();
  });

  it('holds the rest pose when the group has no track', () => {
    const { root } = renderComponent(
      <ChefMotionGroup clock={{ get: () => 0 } as never} track={undefined} rest={{ opacity: 0.5 }} origin={undefined}>
        {null}
      </ChefMotionGroup>,
    );
    const group = root.findByType(G);
    expect(group.props['transform']).toMatch(/^matrix\(1 0 -?0 1 0 0\)$/);
    expect(group.props['opacity']).toBe(0.5);
  });
});
